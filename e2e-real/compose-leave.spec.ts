import { expect, test, type Page } from '@playwright/test';
import { act, actionId, API, fkey, knowPeer, line, open, PEER, SERVICE, words } from './core';
import { read } from './replies';

test.skip(process.env.GALE_REAL_MODE !== 'pair', 'disposable controller-free pair only');

async function compose(page: Page) {
  await open(page);
  await page.keyboard.press(fkey('compose'));
  await expect(page.getByTestId('shown')).toHaveAttribute('data-compose-ready', 'ready');
  const template = await page.getByTestId('f-template').inputValue();
  const form = await read('compose_form', { template });
  const item = (form.fields as { key: string; default?: string; label: string }[]).find(f => f.key === 'class')!;
  expect(item.default).toBeTruthy();
  await expect(page.getByTestId('f-more-class')).toHaveValue(item.default!);
  return item;
}

test('COMPOSE leaves untouched core defaults without claiming that the operator typed them', async ({ page }) => {
  const before = (await read('queue')).messages;
  await compose(page);
  await page.getByTestId(actionId('compose', 'back')).click();
  await expect(page.getByTestId('compose-leave')).toHaveCount(0);
  await expect(page.getByTestId('screen-id')).toHaveText('MAIN');
  expect((await read('queue')).messages).toEqual(before);
});

test('COMPOSE still asks after the operator clears a nonempty default and keeps the edit on No', async ({ page }) => {
  const before = (await read('queue')).messages;
  const item = await compose(page);
  const field = page.getByTestId('f-more-class');
  await field.selectOption('');
  await page.getByTestId(actionId('compose', 'back')).click();
  await expect(page.getByTestId('compose-leave-typed')).toContainText(item.label);
  await page.keyboard.press(act('compose', 'stay'));
  await expect(page.getByTestId('compose-leave')).toHaveCount(0);
  await expect(field).toHaveValue('');
  expect((await read('queue')).messages).toEqual(before);
});

// web#69 point 2: after Esc the cursor was in no field, New message did nothing on its own screen, and the
// text typed next went into other fields than To.
test('COMPOSE puts the cursor in the first field to fill when New message is pressed again after Esc', async ({ page }) => {
  const before = (await read('queue')).messages;
  await compose(page);
  const to = page.getByTestId('f-to_station');
  const subject = page.getByTestId('f-subject');
  const body = page.getByTestId('f-text');
  const again = async (from: typeof to) => {
    await page.keyboard.press(act('compose', 'back'));
    await expect(from).not.toBeFocused();
    await page.keyboard.press(fkey('compose'));
  };

  await expect(to).toBeFocused();
  await again(to);
  await expect(to).toBeFocused();
  await page.keyboard.type(PEER);

  await again(to);
  await expect(subject).toBeFocused();
  await page.keyboard.type('NET');

  // With the leave question open (a second Esc), New message closes it and drops nothing.
  await page.keyboard.press(act('compose', 'back'));
  await page.keyboard.press(act('compose', 'back'));
  await expect(page.getByTestId('compose-leave')).toBeVisible();
  await page.keyboard.press(fkey('compose'));
  await expect(page.getByTestId('compose-leave')).toHaveCount(0);
  await expect(body).toBeFocused();
  await page.keyboard.type('ONE');

  // With every field filled the cursor goes to Text, also from To: the address gets no more characters.
  await to.focus();
  await again(to);
  await expect(body).toBeFocused();
  await page.keyboard.type(' LINE');
  await expect(to).toHaveValue(PEER);
  await expect(subject).toHaveValue('NET');
  await expect(body).toHaveValue('ONE LINE');

  await page.getByTestId(actionId('compose', 'back')).click();
  await page.getByTestId(actionId('compose', 'leaveDropIt')).click();
  await expect(page.getByTestId('screen-id')).toHaveText('MAIN');
  expect((await read('queue')).messages).toEqual(before);
});

// web#69 point 2: a To call that the Station book does not hold is named as such before any question. The pair's
// station can send in more than one service, so the screen asks for the service of that call.
test('COMPOSE names a To call that is not in the Station book before any question, and not one that is', async ({ page }) => {
  const call = 'QQ9CCC5'; // a test call, in no book
  const book = async () => ((await read('book_list')).entries as { name: string; call?: string }[]);
  expect((await book()).filter((e) => [e.name, e.call].includes(call))).toEqual([]);
  const held = (await book()).some((e) => e.name === PEER);
  if (!held) await knowPeer();
  try {
    const queue = (await read('queue')).messages;
    const out = (await read('list', { dir: 'out' })).messages;
    const services = (await read('services_list')).services as { service: string; display_name?: string; worked: boolean; transmit: boolean }[];
    expect(services.filter((s) => s.worked && s.transmit).length, 'the pair sends in more than one service').toBeGreaterThan(1);
    const why = words('compose-not-held', { to: call });
    const screen = page.getByTestId('screen-MSG-COMPOSE');
    const label = page.getByTestId('compose-service-label');
    const to = page.getByTestId('f-to_station');

    await compose(page);
    await expect(to).toBeFocused();
    await page.keyboard.type(call);
    await expect(label).toHaveText(words('compose-service-label', { to: call }));
    await expect(page.getByTestId('f-service')).toHaveValue('');
    await page.keyboard.press(act('compose', 'more'));
    await expect(page.getByTestId('shown-service-value')).toHaveText(words('compose-service-unknown', { why }));
    await page.keyboard.press(act('compose', 'send'));
    await expect(page.getByTestId('help-line')).toContainText(words('compose-say-pick-service', { why }));
    await expect(page.getByTestId('confirm')).toHaveCount(0);
    await to.fill('');
    await page.getByTestId(actionId('compose', 'back')).click();
    await expect(page.getByTestId('compose-leave')).toHaveCount(0);
    await expect(page.getByTestId('screen-id')).toHaveText('MAIN');

    // A new page for the call that the book holds: its service comes from the book.
    await compose(page);
    await expect(to).toBeFocused();
    await page.keyboard.type(PEER);
    await page.keyboard.press(act('compose', 'more'));
    const service = ((await read('book_list')).entries as { name: string; service?: string }[]).find((e) => e.name === PEER)!.service;
    const row = services.find((s) => s.service === service)!;
    await expect(page.getByTestId('shown-service-value')).toHaveText(words('compose-service-book', { name: row.display_name || service! }));
    await expect(label).toHaveCount(0);
    await expect(screen).not.toContainText(words('compose-not-held', { to: PEER }));
    // One in the book and one not: the service comes from the book, and the line under To names the other.
    await to.fill(`${PEER} ${call}`);
    await expect(page.getByTestId('compose-not-held')).toHaveText(words('compose-not-held', { to: call }));
    await to.fill('');

    expect((await read('queue')).messages).toEqual(queue);
    expect((await read('list', { dir: 'out' })).messages).toEqual(out);
  } finally {
    if (!held) expect((await line(API, { cmd: 'book_remove', name: PEER })).ok).toBe(true);
  }
});

// The case that web#69 saw: with one service the page asks for none, so nothing but this line names the call.
test('COMPOSE on a station with one service names a To call that is not in the Station book, with nothing opened', async ({ page }) => {
  const call = 'QQ9CCC5'; // a test call, in no book
  type Row = { service: string; worked: boolean; transmit: boolean };
  const worked = async () => ((await read('services_list')).services as Row[]).filter((s) => s.worked);
  const set = async (on: string[]) => {
    const r = await line(API, { cmd: 'settings_set', key: 'services', value: on.join(','), confirm: 'Y' });
    expect(r.ok, String(r.error)).toBe(true);
    expect((await worked()).map((s) => s.service).sort()).toEqual([...on].sort());
  };
  const before = (await worked()).map((s) => s.service);
  const held = ((await read('book_list')).entries as { name: string }[]).some((e) => e.name === PEER);
  if (!held) await knowPeer();
  try {
    await set([SERVICE]);
    const queue = (await read('queue')).messages;
    const remark = page.getByTestId('compose-not-held');
    const to = page.getByTestId('f-to_station');
    await compose(page);
    await expect(to).toBeFocused();
    await expect(remark).toHaveCount(0);
    await page.keyboard.type(call);
    await expect(remark).toBeVisible();
    await expect(remark).toHaveText(words('compose-not-held', { to: call }));
    await expect(page.getByTestId('f-service')).toHaveCount(0);
    await expect(page.getByTestId('shown-service')).toHaveCount(0);
    // The message can go, so the line is a remark, never the red of a field that is wrong.
    const red = await page.evaluate(() => {
      const probe = document.body.appendChild(Object.assign(document.createElement('i'), { style: 'color: var(--red)' }));
      const colour = getComputedStyle(probe).color;
      probe.remove();
      return colour;
    });
    expect(await remark.evaluate((e) => getComputedStyle(e).color)).not.toBe(red);
    for (const known of [PEER, 'ALL']) {
      await to.fill(known);
      await expect(remark).toHaveCount(0);
    }
    await to.fill(`${call} QQ9CCC6`);
    await expect(remark).toHaveText(words('form-edit.not-held-pl', { dest: `${call} QQ9CCC6` }));
    // One in the book and one not: the line names the one that is not.
    await to.fill(`${PEER} ${call}`);
    await expect(remark).toHaveText(words('compose-not-held', { to: call }));
    expect((await read('queue')).messages).toEqual(queue);
  } finally {
    await set(before);
    if (!held) expect((await line(API, { cmd: 'book_remove', name: PEER })).ok).toBe(true);
  }
});

test('COMPOSE never says that a call is not in the Station book when it could not read the book', async ({ page }) => {
  // The real core has the book; the page's request for it is not sent on, so it gets no reply.
  let asked = 0;
  await page.routeWebSocket(/\/ws$/, (ws) => {
    const core = ws.connectToServer();
    ws.onMessage((m) => {
      if (String(m).includes('"cmd":"book_list"')) asked++;
      else core.send(m);
    });
  });
  await open(page);
  await page.keyboard.press(fkey('compose'));
  await expect(page.getByTestId('f-to_station')).toBeFocused();
  await page.keyboard.type('QQ9CCC5');
  await expect(page.getByTestId('compose-not-held')).toHaveText(words('compose-not-held-unreadable'), { timeout: 30_000 });
  expect(asked).toBeGreaterThan(0);
  await expect(page.getByTestId('f-service')).toBeVisible();
  await expect(page.getByTestId('compose-service-label')).toHaveText(words('shown-service-label'));
  await expect(page.getByTestId('screen-MSG-COMPOSE')).not.toContainText(words('compose-not-held', { to: 'QQ9CCC5' }));
  await expect(page.getByTestId('screen-MSG-COMPOSE')).not.toContainText(words('compose-service-label', { to: 'QQ9CCC5' }));
});
