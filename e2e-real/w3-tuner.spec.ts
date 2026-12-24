// W3 TUNER against the real core 76390b1, which does not serve the tuner_* calls yet (they are
// being added, forwarded to the tuner's socket, with a "tuner" block in status). The screen says
// "tuner not available from this core" and offers only g and Esc; the status strip shows no tuner.
import { expect, test } from '@playwright/test';
import { key } from '../e2e/sheet';
import { API, act, fkey, line, open, screenKey, words } from './core';

test.skip(process.env.GALE_REAL_MODE === 'fresh', 'runs against a loopback pair, not a fresh core');

test('TUNER on the real core 76390b1: tuner not available from this core', async ({ page }) => {
  const r = await line(API, { cmd: 'tuner_status' });
  test.skip(r.ok === true, 'this core serves the tuner calls: the screen against it is a later run');
  expect(String(r.error)).toMatch(/^unknown cmd/);
  expect((await line(API, { cmd: 'status' })).tuner).toBeUndefined();
  await open(page);
  await page.keyboard.press(fkey('layer-station'));
  await page.keyboard.press(screenKey('TUNER'));
  await expect(page.getByTestId('screen-id')).toHaveText('TUNER');
  await expect(page.getByTestId('tuner-not-served')).toHaveText(words('tuner.not-available'));
  const again = key('radio-TUNER', 'ask-again');
  const back = key('radio-TUNER', 'back');
  await expect(page.getByTestId('action-bar')).toHaveText(`${again.show ?? again.key} ${again.label}${back.show ?? 'Esc'} ${back.label}`);
  await expect(page.getByTestId('st-tuner')).toHaveCount(0);
  await page.keyboard.press(act('radio-TUNER', 'ask-again'));
  await expect(page.getByTestId('help-line')).toHaveText(words('tuner.not-available'));
});
