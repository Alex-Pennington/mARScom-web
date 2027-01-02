// Only read metadata and inspect the field controls. No form is submitted.
import { expect, test, type Page } from '@playwright/test';
import { fkey, open, screenKey, words } from './core';
import { observe, read } from './replies';

test.skip(process.env.GALE_REAL_MODE !== 'pair', 'controller-free disposable pair only');

type Field = { key: string; shown?: boolean; value?: string; default?: string; kind?: string };

async function inspect(page: Page, form: string) {
  const checkpoint = observe(page);
  const original = await read('form_get', { form });
  await open(page);
  await page.keyboard.press(fkey('layer-station'));
  await page.keyboard.press(screenKey('FORMS'));
  const selected = checkpoint();
  await page.getByTestId('forms-list').getByText(form, { exact: true }).dblclick();
  const reply = await selected('form_get', { form });
  expect(reply.fields).toEqual(original.fields);
  await expect(page.getByTestId('screen-FORM-EDIT')).toHaveAttribute('data-form', form);
  return reply.fields as Field[];
}

test('CHANNEL displays both antenna values from the current station form as read-only text', async ({ page }) => {
  const fields = await inspect(page, 'CHANNEL');
  const value = (key: string) => {
    const field = fields.find(f => f.key === key);
    expect(field).toMatchObject({ shown: true });
    return String(field!.value ?? field!.default ?? '') || words('ff-shown.not-known');
  };
  const rx = page.getByTestId('ff-ant_rx');
  const tx = page.getByTestId('ff-ant_tx');
  await expect(rx).toHaveText(value('ant_rx'));
  await expect(tx).toHaveText(value('ant_tx'));
  expect(await rx.evaluate(el => el.tagName)).toBe('SPAN');
  expect(await tx.evaluate(el => el.tagName)).toBe('SPAN');
});

test('FORM_EDIT opens the initial template text without applying an edit', async ({ page }) => {
  const fields = await inspect(page, 'FORM_EDIT');
  const text = fields.find(f => f.key === 'text');
  expect(text).toMatchObject({ kind: 'textblock' });
  const box = page.getByTestId('ff-text');
  await expect(box).toHaveRole('textbox');
  await expect(box).toHaveValue(String(text!.value ?? text!.default ?? ''));
  expect(await box.evaluate(el => el.tagName)).toBe('TEXTAREA');
  expect((await read('form_get', { form: 'FORM_EDIT' })).fields).toEqual(fields);
});
