// The page's key list (#60) in a real browser: its keys are trusted, so the y that answers a question, a field that
// loses the focus because it is taken away, and the page's layout are proven here (the rest: src/key-list.test.tsx).
import { expect, test, type Page } from '@playwright/test';

const row = (page: Page, key: string) => page.locator(`[data-testid="key-list"] [data-key="${key}"]`);
const ready = (page: Page, key: string, on: boolean) => expect(row(page, key)).toHaveAttribute('data-key-ready', String(on));
const id = (page: Page) => page.getByTestId('screen-id');

test('the list says what a real key does: letters, a field, a question and its y', async ({ page }) => {
  await page.goto('/?stub=1');
  await expect(page.getByTestId('st-core')).toBeVisible();
  const list = page.getByTestId('key-list');
  await expect(list).toHaveAttribute('data-screen-id', 'MAIN');
  await expect(row(page, 'm')).toHaveAttribute('data-key-id', 'screens.MSG-INBOX');
  await ready(page, 'm', true);
  await ready(page, 'q', false);
  await page.keyboard.press('m');
  await expect(list).toHaveAttribute('data-screen-id', 'MSG-INBOX');

  // The find box: letters are typing, and Esc leaves it.
  await expect(row(page, '/')).toHaveAttribute('data-key-id', 'msg-inbox.find');
  await ready(page, 'n', true);
  await page.keyboard.press('/');
  await ready(page, 'n', false);
  await ready(page, 'q', false);
  await expect(row(page, 'Escape')).toHaveAttribute('data-key-id', 'frame.leave-field');
  await page.keyboard.press('n');
  await expect(id(page)).toHaveText('MSG-INBOX');
  await page.keyboard.press('Escape');
  await ready(page, 'n', true);
  await expect(row(page, 'Escape')).toHaveAttribute('data-key-id', 'msg-inbox.back');

  // Radio silence on, then the question that ends it.
  await page.keyboard.press('F11');
  await expect(page.getByTestId('frame')).toBeVisible();
  await expect.poll(() => page.evaluate(() => (window as unknown as { __galeStub: { core: { emcon: boolean } } }).__galeStub.core.emcon)).toBe(true);
  await expect(async () => {
    await page.keyboard.press('F11');
    await expect(page.getByTestId('confirm')).toBeVisible({ timeout: 1000 });
  }).toPass();
  await expect(row(page, 'n')).toHaveAttribute('data-key-id', 'confirm.no');
  await ready(page, 'F3', false);
  await ready(page, 'y', true);
  await page.keyboard.press('y');
  await expect.poll(() => page.evaluate(() => (window as unknown as { __galeStub: { core: { emcon: boolean } } }).__galeStub.core.emcon)).toBe(false);
  await expect(row(page, 'y')).toHaveCount(0);
  await ready(page, 'F11', true);
});

test('a focused field that is taken away or disabled gives the letters back', async ({ page }) => {
  for (const how of ['remove', 'disable']) {
    await page.goto('/?stub=1');
    await ready(page, 'm', true); // the page is up and listens
    await page.keyboard.press('m');
    await expect(page.getByTestId('key-list')).toHaveAttribute('data-screen-id', 'MSG-INBOX');
    await page.keyboard.press('/');
    await ready(page, 'n', false);
    await page.evaluate((h) => { const e = document.activeElement as HTMLInputElement; if (h === 'remove') e.remove(); else e.disabled = true; }, how);
    await ready(page, 'n', true);
    if (how === 'disable') {
      await page.keyboard.press('n');
      await expect(id(page)).toHaveText('MSG-COMPOSE');
    }
  }
});

test('the list takes no room, no focus and no place in the accessibility tree', async ({ page }) => {
  await page.goto('/?stub=1');
  const list = page.getByTestId('key-list');
  await expect(list).toBeHidden();
  expect(await list.boundingBox()).toBeNull();
  expect(await list.textContent()).toBe('');
  const [withList, without] = await page.evaluate(() => {
    const all = () => ['title-bar', 'action-bar', 'status-strip', 'fkey-bar'].map((t) => JSON.stringify(document.querySelector(`[data-testid="${t}"]`)!.getBoundingClientRect()));
    const a = all();
    const el = document.querySelector<HTMLElement>('[data-testid="key-list"]')!;
    const at = el.parentElement!;
    el.remove();
    const b = all();
    at.append(el);
    return [a, b];
  });
  expect(withList).toEqual(without);
});
