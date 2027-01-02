// Use only a throwaway W2 pair after the existing MSG-SEARCH walk.
// The same process must own both ends. Never change permissions, start a
// controller, approve a resend or connect to a real station.
import { expect, test } from '@playwright/test';
import { AIR_MS, API, fkey, line, ME, open, PEER, PEER_API, screenKey, send, SERVICE } from './core';
import { observe, read } from './replies';
import { tid } from '../src/testid';
// Register only with the named fixture. A wrong core mode must fail before any writes.
if (process.env.GALE_RESEND_ROWS === '1') {
  test.beforeAll(() => { expect(process.env.GALE_REAL_MODE).toBe('pair'); });
  test('RESENDS preserves the four request ids in core order without sending again', async ({ page }) => {
    test.setTimeout(90_000);
    for (const [port, station] of [[API, ME], [PEER_API, PEER]] as const) {
      expect(await line(port, { cmd: 'status' })).toMatchObject({
        ok: true, station, modem: 'loopback', emcon: false, queued: 0,
      });
      expect((await line(port, { cmd: 'training_status' })).on).toBe(false);
    }
    const queue = async () => (await read('parts_queue', { limit: '1000' })).rows as { request: string }[];
    expect(await queue()).toEqual([]);
    // W2's card exchange lets each endpoint verify its own synthetic peer.
    for (const [from, to] of [[API, PEER_API], [PEER_API, API]]) {
      const card = await line(from, { cmd: 'station_card' });
      expect(card.ok).toBe(true);
      expect((await line(to, { cmd: 'card_import', text: String(card.card) })).ok).toBe(true);
    }
    const tag = 'AUDITROW';
    const put = (port: number, to: string, text: string) =>
      send(port, { service: SERVICE, template: 'FREE_FORM', routing: to, to, text });
    const requests = [];
    for (let part = 1; part <= 4; part++) {
      await put(API, PEER, `PART ${part} OF 4 PNA TAPE ${tag}\nPRACTICE PART LINE ${part}\nEND PART ${part} OF 4`);
    }
    for (let part = 1; part <= 4; part++) {
      const id = await put(PEER_API, ME, `PNA PARTS REQUEST TAPE ${tag}\nMISSING ${part}\nEND REQUEST`);
      requests.push(id);
      await expect.poll(async () => (await queue()).map(r => r.request), { timeout: AIR_MS }).toContain(id);
    }
    const before = await queue();
    expect(before.map(r => r.request).sort()).toEqual([...requests].sort());
    const checkpoint = observe(page);
    await open(page);
    await page.keyboard.press(fkey('layer-station'));
    const answer = checkpoint();
    await page.keyboard.press(screenKey('RESENDS'));
    const shown = (await answer('parts_queue')).rows as { request: string }[];
    expect(shown.map(r => r.request)).toEqual(before.map(r => r.request));
    for (const [index, row] of shown.entries()) {
      const item = page.getByTestId(tid('resends-row-' + index));
      await expect(item).toHaveAttribute('data-id', row.request);
      await expect(item).toContainText(tag);
    }
    expect((await queue()).map(r => r.request)).toEqual(before.map(r => r.request));
  });
}
