import { expect, test, type Page } from '@playwright/test';
import { act, actionId, API, fkey, knowPeer, line, open, PEER, words } from './core';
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

    expect((await read('queue')).messages).toEqual(queue);
    expect((await read('list', { dir: 'out' })).messages).toEqual(out);
  } finally {
    if (!held) expect((await line(API, { cmd: 'book_remove', name: PEER })).ok).toBe(true);
  }
});
