// On an isolated new pair, the only outgoing practice message belongs to this test.
// Reload replaces the temporary practice store. Never run this against a shared store.
import { expect, test } from '@playwright/test';
import { act, API, fkey, line, literal, open, sameConnection, words } from './core';
import { read } from './replies';
import { REQUEST_TIMEOUT_MS } from '../src/core/client';

// Register only with the named fixture. A wrong core mode must fail before any writes.
if (process.env.GALE_FRESH_PRACTICE === '1') {
  test.beforeAll(() => { expect(process.env.GALE_REAL_MODE).toBe('pair'); });
  test('VIEW names the missing practice record when the store reloads before opening', async ({ page }) => {
    test.setTimeout(90_000);
    expect(await line(API, { cmd: 'training', on: 'Y' })).toMatchObject({ ok: true, on: true });
    try {
      expect(await read('status')).toMatchObject({ training: true, emcon: true });
      expect((await read('list', { dir: 'out' })).messages).toEqual([]);
      const held = await read('compose_send', { expect_store: 'training', hold: 'Y', service: 'mars',
        template: 'PLAIN', to_station: 'TRAIN-NCS', text: 'LOCAL PRACTICE ONLY' });
      expect(held.training).toBe(true);
      expect(held.id).toBeTruthy();
      const id = String(held.id);
      expect((await read('get', { id })).messages).toMatchObject([{ id, state: 'held' }]);
      const core = await sameConnection(page);
      await open(page);
      await page.keyboard.press(fkey('outbox'));
      const row = page.getByTestId('outbox-row-0');
      await expect(row).toHaveAttribute('data-id', id);
      await row.click();
      await expect(row).toHaveAttribute('aria-selected', 'true');
      // Submit reload then Read over the same connection. The read queues behind the
      // reload and arrives before a list refresh can drop the original selection.
      const reload = core.send({ cmd: 'training', reload: 'Y' });
      await page.keyboard.press(act('msg-outbox', 'read'));
      expect(await reload).toMatchObject({ ok: true, on: true });
      const missing = await core.send({ cmd: 'get', id });
      expect(missing).toMatchObject({ ok: false, training: true });
      expect(missing.error).toBeTruthy();
      // Depending on reload duration, the pre-read store check can time out,
      // or the read can complete with the core's missing-record refusal.
      const timeout = words('core.no-reply-in', { s: Math.round(REQUEST_TIMEOUT_MS / 1000) });
      const reasons = [words('store.status-unread', { error: timeout }), String(missing.error)];
      const expected = reasons.map(error => literal(words('view-error.open', { id, error })));
      await expect(page.getByTestId('view-error')).toHaveText(new RegExp(`^(${expected.join('|')})$`));
      await expect(page.getByTestId('view-from')).toHaveCount(0);
      expect((await read('queue')).messages).toEqual([]);
    } finally {
      await page.close();
      expect(await line(API, { cmd: 'training', on: 'N' })).toMatchObject({ ok: true, on: false });
    }
  });
}
