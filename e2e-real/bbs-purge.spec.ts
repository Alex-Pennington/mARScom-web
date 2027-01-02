/** BBS-SETUP's purge panel on the real core: a wrong age is refused, and an age with nothing to purge says so. */
import { expect, test } from '@playwright/test';
import { act, API, fkey, ids, line, open, screenKey, words, wordsLike } from './core';

test('the purge panel: a wrong number of days asks nothing; with nothing that old, nothing is purged', async ({ page }) => {
  const before = await ids(API, 'in');
  const dry = await line(API, { cmd: 'purge', dry_run: 'Y', days: '3650' });
  expect(dry).toMatchObject({ ok: true, count: 0 });
  await open(page);
  await page.keyboard.press(fkey('layer-station'));
  await page.keyboard.press(screenKey('BBS-SETUP'));
  await page.keyboard.press(act('bbs-setup', 'purge'));
  const days = page.getByTestId('f-purge-days');
  await expect(page.getByTestId('panel-purge')).toBeVisible();
  await days.fill('0');
  await days.press('Enter');
  await expect(page.getByTestId('help-line')).toContainText(words('bbs-setup.days'));
  await expect(page.getByTestId('confirm')).toHaveCount(0);
  await expect(days).toBeVisible();
  await days.fill('3650');
  await days.press('Enter');
  await expect(page.getByTestId('help-line')).toContainText(wordsLike('bbs-acts.purge-nothing'));
  await expect(page.getByTestId('panel-purge')).toHaveCount(0);
  expect(await ids(API, 'in')).toEqual(before);
});
