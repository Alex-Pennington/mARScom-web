// Observe both stores on the real pair. No setting or radio permission changes.
import { expect, test, type Page } from '@playwright/test';
import { act, fkey, open, screenKey, words } from './core';
import { observe, read } from './replies';
import { tid } from '../src/testid';
test.skip(process.env.GALE_REAL_MODE !== 'pair', 'isolated real loopback pair only');

async function settings(page: Page) {
  await open(page);
  await page.keyboard.press(fkey('layer-station'));
  await page.keyboard.press(screenKey('SETTINGS'));
  await expect(page.getByTestId('settings-rows-row-0')).toBeVisible();
}
// T1 normally releases silence before opening the browser. This check needs the original restart state.
if (process.env.GALE_RESTART_FIXTURE === '1') test('SETTINGS reports restart silence and F11 cancellation preserves the core state', async ({ page }) => {
  const start = observe(page)();
  await settings(page);
  const before = await start('status');
  expect(before).toMatchObject({ emcon: true, emcon_cause: 'restart' });
  await expect(page.getByTestId('settings-emcon').locator('b')).toHaveText(words('settings-emcon.on'));
  await expect(page.getByTestId('settings-emcon-restart')).toHaveText(words('settings-emcon-restart'));
  await page.getByTestId(tid('fkey-' + fkey('emcon'))).click();
  await expect(page.getByTestId('confirm')).toBeVisible();
  await page.keyboard.press(act('confirm', 'no'));
  await expect(page.getByTestId('confirm')).toHaveCount(0);
  expect(await read('status')).toMatchObject({ emcon: before.emcon, emcon_cause: before.emcon_cause });
});
// T1 normally releases silence before opening the browser. This check needs the original restart state.
if (process.env.GALE_RESTART_FIXTURE === '1') test('Practice reports real silence separately and shows more only for a truncated inbox', async ({ page }) => {
  test.setTimeout(100_000);
  expect((await read('training_status')).on).toBe(false);
  const real = await read('status');
  expect(real.emcon).toBe(true);
  try {
    expect((await read('training', { on: 'Y' })).on).toBe(true);
    const checkpoint = observe(page);
    const start = checkpoint();
    await settings(page);
    expect(await start('training_status')).toMatchObject({ real: { emcon: true } });
    await expect(page.getByTestId('settings-emcon-real').locator('b')).toHaveText(words('settings-emcon.on'));
    const list = checkpoint();
    await page.keyboard.press(fkey('inbox'));
    const first = await list('list', { dir: 'in', limit: 50 });
    expect(first).toMatchObject({ training: true, more: true });
    expect(first.messages).toHaveLength(50);
    await expect(page.getByTestId('more')).toHaveText(words('msg.more'));
    await page.keyboard.press(fkey('outbox'));
    await expect(page.getByTestId('screen-id')).toHaveText('MSG-OUTBOX');
    expect((await list('list', { dir: 'out' })).more).toBe(false);
    await expect(page.getByTestId('more')).toHaveCount(0);
  } finally {
    await page.close();
    expect((await read('training', { on: 'N' })).on).toBe(false);
    expect(await read('status')).toMatchObject({ emcon: real.emcon, sent: real.sent });
  }
});

// Exercise the real reconnect path before the normal two-second retry.
// Close the browser's actual /ws connection. Never synthesize a frame or
// handle a request. Keep the independent line API available to check recovery.
test('Link loss warns the operator and navigation fails closed until a real reply returns', async ({ page }) => {
  const checkpoint = observe(page);
  const start = checkpoint();
  await open(page);
  await page.keyboard.press(fkey('layer-station'));
  const initial = await start('status');
  const context = page.context();
  const cdp = await context.newCDPSession(page);
  try {
    const proto = await cdp.send('Runtime.evaluate', { expression: 'WebSocket.prototype' });
    const { objects } = await cdp.send('Runtime.queryObjects', { prototypeObjectId: proto.result.objectId! });
    const closed = await cdp.send('Runtime.callFunctionOn', {
      objectId: objects.objectId!,
      functionDeclaration: `function () {
        const active = this.filter(ws => ws.readyState === WebSocket.OPEN && ws.url.endsWith('/ws'));
        for (const ws of active) ws.close();
        return active.length;
      }`,
      returnByValue: true,
    });
    expect(closed.exceptionDetails).toBeUndefined();
    expect(closed.result.value).toBe(1);
    await expect(page.getByTestId('coredown-band')).toHaveText(words('band.core-down'));
    expect((await read('status')).station).toBe(initial.station);
    await page.keyboard.press(screenKey('BBS-SETUP'));
    await expect(page.getByTestId('bbs-error')).toHaveText(/\S/);
    await page.keyboard.press(fkey('main'));
    await page.keyboard.press(screenKey('SETTINGS'));
    await expect(page.getByTestId('settings-why')).toHaveText(/\S/);
    await page.keyboard.press(act('radio-SETTINGS', 'book'));
    await expect(page.getByTestId('book-auto-unavailable')).toHaveText(/\S/);
    const resumed = checkpoint();
    await expect(page.getByTestId('st-core')).toHaveText(words('strip.core-up'), { timeout: 15_000 });
    expect((await resumed('status')).station).toBe(initial.station);
    await expect(page.getByTestId('coredown-band')).toHaveCount(0);
  } finally {
    await cdp.detach();
  }
});
