import { expect, test, type Page } from '@playwright/test';
import { act, actionId, fkey, open } from './core';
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
