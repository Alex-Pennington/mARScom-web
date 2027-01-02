// Real pair only. Inspect station and message forms without applying or sending them.
import { expect, test, type Page } from '@playwright/test';
import { act, actionId, API, fkey, line, ME, open, screenKey, words } from './core';
import { observe, read } from './replies';

test.skip(process.env.GALE_REAL_MODE !== 'pair', 'disposable controller-free pair only');

type Field = { key: string; label: string; kind: string; required: boolean; default?: string; value?: string; secret?: boolean };
type Issue = { field: string; level: string; text: string; fix: string };
const field = (form: Record<string, unknown>, key: string) => {
  const item = (form.fields as Field[]).find(f => f.key === key);
  expect(item, key).toBeDefined();
  return item!;
};

async function compose(page: Page) {
  const checkpoint = observe(page);
  await open(page);
  const opened = checkpoint();
  await page.keyboard.press(fkey('compose'));
  await expect(page.getByTestId('shown')).toHaveAttribute('data-compose-ready', 'ready');
  const template = 'GENADMIN_SIMPLE';
  const form = await opened('compose_form', { template });
  expect(form.fields).toEqual((await read('compose_form', { template })).fields);
  const select = async (template: string) => {
    const selected = checkpoint();
    await page.getByTestId('f-template').selectOption(template);
    const form = await selected('compose_form', { template });
    // The core resolves the time defaults on every request. A minute can turn between reads.
    const names = (r: Record<string, unknown>) => (r.fields as Field[]).map(f => f.key);
    expect(names(form)).toEqual(names(await read('compose_form', { template })));
    await expect(page.getByTestId('shown')).toHaveAttribute('data-compose-ready', 'ready');
    return form;
  };
  return { form, opened, select, checkpoint };
}

test('COMPOSE maps the core’s required fields, defaults and errors, then keeps a draft on No', async ({ page }) => {
  const before = (await read('queue')).messages;
  const { form, opened } = await compose(page);
  await expect(page.getByTestId('screen-MSG-COMPOSE')).toBeVisible();
  await expect(page.getByTestId('compose-title')).toHaveText(words('compose-title'));
  await expect(page.getByTestId('shown-caption')).toContainText(String(form.title));
  const origin = field(form, 'originator');
  expect(origin.default).toBe(ME);
  await expect(page.getByTestId('shown-originator')).toContainText(origin.default!);
  await expect(page.getByTestId('shown-to')).toContainText(field(form, 'to').label);
  const checked = await opened('compose_check', { template: form.template });
  expect(checked.ready).toBe(false);
  const fix = (name: string) => {
    const item = (checked.issues as Issue[]).find(i => i.field === name && i.level === 'error');
    expect(item?.fix, name).toBeTruthy();
    return item!.fix;
  };
  await expect(page.getByTestId('issue-to_station')).toContainText(fix('routing'));
  await expect(page.getByTestId('issue-subject')).toContainText(fix('subj'));
  await expect(page.getByTestId('issue-text')).toContainText(fix('remarks'));
  await page.getByTestId(actionId('compose', 'more')).click();
  await expect(page.getByTestId('shown-to_station')).toContainText(field(form, 'to_station').label);
  await expect(page.getByTestId('shown-service-label')).toHaveText(words('shown-service-label'));
  const subject = page.getByTestId('f-subject');
  await subject.fill('LOCAL DRAFT');
  await page.getByTestId(actionId('compose', 'back')).click();
  await expect(page.getByTestId('compose-leave-title')).toHaveText(words('compose-leave-title'));
  await page.keyboard.press(act('compose', 'stay'));
  await expect(subject).toHaveValue('LOCAL DRAFT');
  expect((await read('queue')).messages).toEqual(before);
});

test('COMPOSE changes between area, service and plain forms without stale fields', async ({ page }) => {
  const { select, checkpoint } = await compose(page);
  const selected = checkpoint();
  const spot = await select('COMSPOT');
  expect(field(spot, 'area')).toMatchObject({ required: true, default: '' });
  const area = page.getByTestId('f-more-area');
  await expect(area).toHaveValue('');
  await expect(area).toHaveAccessibleName(field(spot, 'area').label);
  const check = await selected('compose_check', { template: 'COMSPOT' });
  const issue = (check.issues as Issue[]).find(i => i.field === 'area' && i.level === 'error');
  expect(issue).toBeDefined();
  await expect(page.getByTestId('issue-more-area')).toHaveText(`${issue!.text} ${issue!.fix}`);
  await page.getByTestId(actionId('compose', 'more')).click();
  const country = field(spot, 'country');
  expect(country.default).toBeTruthy();
  await expect(page.getByTestId('shown-country')).toContainText(country.default!);
  const svc = await select('SVC');
  await expect(area).toHaveCount(0);
  expect(field(svc, 'svc_text')).toMatchObject({ kind: 'lines', required: true });
  const serviceText = page.getByTestId('f-more-svc_text');
  await expect(serviceText).toHaveAccessibleName(field(svc, 'svc_text').label);
  await expect(serviceText).toHaveValue('');
  const plain = await select('PLAIN');
  expect((plain.fields as Field[]).map(f => f.key)).toEqual(['to_station', 'text']);
  await expect(serviceText).toHaveCount(0);
  await expect(page.getByTestId('shown-class')).toContainText(words('shown-class-value'));
  await expect(page.getByTestId('shown-dtg')).toContainText(words('shown-dtg-value'));
  await expect(page.getByTestId('shown-key')).toContainText(words('shown-key-value'));
  await select('FREE_FORM');
  const procedure = 'ACP126_SIMPLE';
  const picked = checkpoint();
  await page.getByLabel(words('compose-procedure-label')).selectOption(procedure);
  const alternate = await picked('compose_form', { template: 'FREE_FORM', procedure });
  const calls = field(alternate, 'calls');
  expect(calls).toMatchObject({ required: true, default: '' });
  await expect(page.getByTestId('f-more-calls')).toHaveAccessibleName(calls.label);
});

test('FORMS distinguishes a public fingerprint from a masked passphrase without entering either', async ({ page }) => {
  const checkpoint = observe(page);
  await open(page);
  await page.keyboard.press(fkey('layer-station'));
  await page.keyboard.press(screenKey('FORMS'));
  const inspect = async (form: string) => {
    const original = await read('form_get', { form });
    const selected = checkpoint();
    await page.getByTestId('forms-list').getByText(form, { exact: true }).dblclick();
    const reply = await selected('form_get', { form });
    expect(reply.fields).toEqual(original.fields);
    await expect(page.getByTestId('screen-FORM-EDIT')).toHaveAttribute('data-form', form);
    return reply;
  };
  const card = await inspect('CARD_CHECK');
  const fingerprint = field(card, 'fingerprint');
  expect(fingerprint.required).toBe(true);
  expect(fingerprint.secret).toBeFalsy();
  const visible = page.getByTestId('ff-fingerprint');
  await expect(visible).toHaveAttribute('type', 'text');
  await expect(visible).toHaveValue(fingerprint.value ?? fingerprint.default ?? '');
  await page.getByTestId(actionId('form-edit', 'back')).click();
  const backup = await inspect('BACKUP');
  expect(field(backup, 'passphrase').secret).toBe(true);
  const masked = page.getByTestId('ff-passphrase');
  await expect(masked).toHaveAttribute('type', 'password');
  await expect(masked).toHaveValue('');
});

test('COMPOSE exposes published mode choices but masks the draft on a listen-only form refusal', async ({ page }) => {
  const service = 'amateur';
  const name = 'AUDITBOOK';
  type Service = { service: string; listen_only: boolean; payload_modes: string[]; voice_modes: string[] };
  const row = ((await read('services_list')).services as Service[]).find(s => s.service === service)!;
  expect(row.listen_only).toBe(true);
  expect(row.payload_modes.length).toBeGreaterThan(0);
  expect(row.voice_modes.length).toBeGreaterThan(0);
  const before = (await read('queue')).messages;
  const entries = (await read('book_list')).entries as { name: string }[];
  expect(entries.some(e => e.name === name)).toBe(false);
  await read('book_put', { kind: 'station', name, call: name, service });
  try {
    const { checkpoint } = await compose(page);
    const selected = checkpoint();
    await page.getByTestId('f-to_station').fill(name);
    const refused = await selected('compose_form', { service }, false);
    expect(refused.error).toBeTruthy();
    await expect(page.getByTestId('shown')).toHaveAttribute('data-compose-ready', 'blind');
    await expect(page.getByTestId('compose-error')).toContainText(String(refused.error));
    await expect(page.getByTestId('blind-note')).toHaveText(words('secret.blind-note'));
    await expect(page.getByTestId('compose-payload-mode-label')).toHaveText(words('compose-payload-mode-label'));
    const mode = page.getByTestId('f-payload-mode');
    await expect(mode).toHaveValue(row.payload_modes[0]);
    await expect(mode.locator('option')).toHaveText(row.payload_modes);
    const voice = page.getByTestId('compose-send-voice-clip');
    await expect(voice).toHaveText(words('compose-send-voice-clip'));
    await expect(voice).toBeDisabled();
    expect((await read('queue')).messages).toEqual(before);
  } finally {
    await read('book_remove', { name });
  }
});

type Row = { id: string; from: string; tag?: string; state: string; unverified?: boolean; receipted?: boolean };
const pending = () => read('pending', { limit: '1000' });
const list = async (dir: 'in' | 'out') => {
  const r = await read('list', { dir, limit: '50' });
  expect(r.training).toBe(true);
  return r.messages as Row[];
};

test.describe('practice samples', () => {
  test.beforeAll(async () => {
    test.setTimeout(90_000);
    expect(await line(API, { cmd: 'training', on: 'Y' })).toMatchObject({ ok: true, on: true });
  });
  test.afterAll(async () => {
    expect(await line(API, { cmd: 'training', on: 'N' })).toMatchObject({ ok: true, on: false });
  });

  test('PENDING identifies the batch and keeps every pending record on No', async ({ page }) => {
    const checkpoint = observe(page);
    const before = await pending();
    const ids = (before.pending as Row[]).map(row => row.id);
    expect(ids.length).toBeGreaterThan(0);
    expect(before.pending_count).toBe(ids.length);
    await open(page);
    await page.keyboard.press(fkey('layer-station'));
    const opened = checkpoint();
    await page.getByTestId('fkey-F4').click();
    expect((await opened('pending')).pending_count).toBe(ids.length);
    await expect(page.getByTestId('screen-MSG-PENDING')).toBeVisible();
    await expect(page.getByTestId('pending-counts-needs-action')).toHaveText(`${words('pending-counts-needs-action')} ${ids.length}`);
    await expect(page.getByTestId('list-head-1')).toHaveText(words('pending-list-head-1'));
    const keys = page.getByTestId('key-list');
    await expect(keys).toHaveAttribute('data-screen-id', 'MSG-PENDING');
    await expect(keys.locator('[data-key-id="msg-pending.allDone"]')).toHaveAttribute('data-key-ready', 'true');
    const checked = checkpoint();
    await page.keyboard.press(act('msg-pending', 'allDone'));
    expect(((await checked('pending')).pending as Row[]).map(r => r.id)).toEqual(ids);
    await expect(page.getByTestId('confirm')).toBeFocused();
    await expect(page.getByTestId('confirm-line').nth(1)).toContainText(ids.slice(0, 8).join(', '));
    await expect(page.getByTestId('confirm-question')).toHaveText(words('ask-mark-all.question-pending'));
    await page.keyboard.press(act('confirm', 'no'));
    await expect(page.getByTestId('confirm')).toHaveCount(0);
    expect((await pending()).pending).toEqual(before.pending);
  });

  test('VIEW opens the selected received text and dismisses the tag editor unchanged', async ({ page }) => {
    const checkpoint = observe(page);
    const [row] = await list('in');
    expect(row.unverified).toBe(false);
    const before = await read('get', { id: row.id });
    await open(page);
    await page.keyboard.press(fkey('inbox'));
    const chosen = page.getByTestId('inbox-row-0');
    await expect(chosen).toHaveAttribute('data-id', row.id);
    const opened = checkpoint();
    await chosen.dblclick();
    const reply = await opened('get', { id: row.id });
    expect(reply.messages).toMatchObject([{ id: row.id, from: row.from, direction: 'in' }]);
    await expect(page.getByTestId('screen-MSG-VIEW')).toBeVisible();
    await expect(page.getByTestId('view-head-prec-label')).toHaveText(words('view-head-prec-label'));
    await expect(page.getByTestId('view-from')).toHaveText(row.from);
    const text = page.getByTestId('tab-TEXT');
    await text.click();
    await expect(text).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByTestId('view-pane')).toHaveAttribute('data-tab', 'TEXT');
    await page.keyboard.press(act('msg-view', 'tag'));
    await expect(page.getByTestId('panel-tag')).toContainText(words('panel-tag-title'));
    await expect(page.getByTestId('f-tag')).toHaveValue((before.inbox as Row[])[0].tag ?? '');
    await page.keyboard.press(act('msg-view', 'close'));
    await expect(page.getByTestId('panel-tag')).toHaveCount(0);
    const out = await list('out');
    // Opening the panel reads its explanation. Never request or confirm a retransmission.
    await page.keyboard.press(act('msg-view', 'sendAgain'));
    const notice = page.getByTestId('tx-sends');
    await expect(notice).toHaveText(words(reply.corrected_text ? 'view-sends.corrected' : 'view-sends.received'));
    await page.keyboard.press(act('msg-view', 'close3'));
    await expect(notice).toHaveCount(0);
    expect(await list('out')).toEqual(out);
    const after = await read('get', { id: row.id });
    expect((after.inbox as Row[])[0].tag).toEqual((before.inbox as Row[])[0].tag);
    expect(after.corrected_text).toEqual(before.corrected_text);
  });

  test('KEYS shows the practice station already accepted by the core', async ({ page }) => {
    type Master = { station: string };
    const checkpoint = observe(page);
    const masters = await read('keymaster_list');
    expect(masters.training).toBe(true);
    expect(masters.undecided).toEqual([]);
    const [{ station }] = masters.accepted as Master[];
    expect(station).toBeTruthy();
    await open(page);
    await page.keyboard.press(fkey('layer-station'));
    const opened = checkpoint();
    await page.keyboard.press(screenKey('KEYS'));
    expect(((await opened('keymaster_list')).accepted as Master[])[0].station).toBe(station);
    const first = page.getByTestId('keys-list-row-0');
    await expect(first).toHaveAttribute('data-id', `accepted-${station}`);
    await expect(first).toContainText(words('keys.head.accepted'));
    await expect(first).toContainText(station);
  });
  // Held records require a dedicated store that is still in restart silence.
  if (process.env.GALE_RESTART_FIXTURE === '1') test('OUTBOX distinguishes arrival marks on two held practice messages', async ({ page }) => {
    // Held, only in the practice store, under radio silence. No release, keying or retry.
    const checkpoint = observe(page);
    expect(await read('status')).toMatchObject({ training: true, emcon: true });
    const before = (await read('queue')).messages;
    const ids: string[] = [];
    for (const text of ['FIRST LOCAL NOTE', 'SECOND LOCAL NOTE']) {
      const held = await read('compose_send', { expect_store: 'training', hold: 'Y', service: 'mars',
        template: 'PLAIN', to_station: 'TRAIN-NCS', text });
      expect(held.training).toBe(true);
      expect(held.id).toBeTruthy();
      ids.push(String(held.id));
    }
    const [first, second] = await list('out');
    expect([first.id, second.id].sort()).toEqual(ids.sort());
    for (const row of [first, second]) expect(row).toMatchObject({ core_state: 'held', receipt: null, receipted: false });
    await open(page);
    const opened = checkpoint();
    await page.getByTestId('fkey-F5').click();
    const out = await opened('list', { dir: 'out' });
    expect((out.messages as Row[]).slice(0, 2)).toEqual([first, second]);
    await expect(page.getByTestId('screen-MSG-OUTBOX')).toBeVisible();
    const group = page.getByTestId('msg-list-group');
    await expect(group).toHaveText(words('arrived-col'));
    await expect(group).toHaveAttribute('colspan', '3');
    await expect(page.getByTestId('outbox-row-0')).toHaveAttribute('data-id', first.id);
    const selected = page.getByTestId('outbox-row-1');
    await expect(selected).toHaveAttribute('data-id', second.id);
    const detail = checkpoint();
    await selected.click();
    await expect(selected).toHaveAttribute('aria-selected', 'true');
    await page.keyboard.press(act('msg-outbox', 'read'));
    const current = await detail('get', { id: second.id });
    expect(current.messages).toMatchObject([{ id: second.id, direction: 'out', state: 'held', receipted: false }]);
    await expect(page.getByTestId('view-arrived-title')).toHaveText(words('arrived-col'));
    await expect(page.getByTestId('view-mark-ack-label')).toHaveText(words('arrived-ack'));
    await expect(page.getByTestId('view-mark-delivery-label')).toHaveText(words('arrived-delivery'));
    await expect(page.getByTestId('view-mark-receipt-label')).toHaveText(words('arrived-receipt'));
    await expect(page.getByTestId('view-mark-receipt')).toHaveText(words('view-receipt.none'));
    expect((await read('queue')).messages).toEqual(before);
    expect(await read('status')).toMatchObject({ training: true, emcon: true });
  });
});
