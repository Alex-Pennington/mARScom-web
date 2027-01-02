// A text names a key from the key table (web#36), on the page a real core serves: the help line of
// SETTINGS names the keys that change a setting and find one. The keys come from the sheet's key table;
// no token is left unfilled, and the named find key does find.
import { expect, test } from '@playwright/test';
import { key } from '../e2e/sheet';
import { act, fkey, open, screenKey, words } from './core';

const named = (table: string, name: string): string => key(table, name).show ?? key(table, name).key;

test('SETTINGS on the real core: the help line names its keys as the key table has them', async ({ page }) => {
  await open(page);
  await page.keyboard.press(fkey('layer-station'));
  await page.keyboard.press(screenKey('SETTINGS'));
  await expect(page.getByTestId('screen-id')).toHaveText('SETTINGS');
  const help = page.getByTestId('help-line');
  await expect(help).toHaveAttribute('data-text-id', 'screen-SETTINGS.help');
  await expect(help).toHaveText(words('screen-SETTINGS.help'));
  await expect(help).toContainText(`changed with ${named('radio-SETTINGS', 'change')},`);
  await expect(help).toContainText(`${named('radio-SETTINGS', 'find')} finds one`);
  await expect(help).not.toContainText('{key:');
  // The key that the line names opens the find box.
  await page.keyboard.press(act('radio-SETTINGS', 'find'));
  await expect(page.getByTestId('settings-filter')).toBeFocused();
});
