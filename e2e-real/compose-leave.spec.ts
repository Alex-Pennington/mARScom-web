import { expect, test, type Page } from '@playwright/test';
import { act, actionId, fkey, open, PEER } from './core';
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
