// Existing station simulator and replay-only scanner, three old calls on one worked service.
// Dedicated empty loopback pair. Only read the received traffic and the blank compose form.
import { expect, test } from '@playwright/test';
import { act, fkey, open, screenKey, words } from './core';
import { observe, read } from './replies';

type Call = { start: number; end: number; caller: string; called: string[]; amd: string[]; service: string };
const service = 'afmars';
async function calls() {
  const reply = await read('word_feed', { service });
  expect(reply.available).toBe(true);
  const rows = reply.transmissions as Call[];
  expect(rows).toHaveLength(3);
  for (const row of rows) expect(row).toMatchObject({ service, amd: ['UNIT TEST'] });
  return rows;
}

if (process.env.GALE_REAL_MODE === 'audit-replay') {
  test('MAIN and CALLS identify the three scanner calls in core order', async ({ page }) => {
    const rows = await calls();
    expect((await read('word_feed')).transmissions).toEqual(rows);
    await open(page);
    const received = page.getByTestId('recv-AMD');
    await expect(received).toHaveCount(rows.length);
    for (const [i, row] of rows.entries()) {
      await expect(received.nth(i)).toHaveAttribute('data-id', `amd-${row.start}-0`);
      await expect(received.nth(i)).toContainText(row.amd[0]);
    }
    await page.keyboard.press(fkey('layer-station'));
    await page.keyboard.press(screenKey('DETAILS'));
    await expect(page.getByTestId('screen-id')).toHaveText('DETAILS');
    await page.keyboard.press(act('radio-DETAILS', 'calls'));
    await expect(page.getByTestId('screen-id')).toHaveText('CALLS');
    const list = [page.getByTestId('calls-list-row-0'), page.getByTestId('calls-list-row-1'), page.getByTestId('calls-list-row-2')];
    for (const [i, row] of rows.entries()) {
      await expect(list[i]).toHaveAttribute('data-id', `${row.start}-${row.caller}-${i}`);
      await expect(list[i]).toContainText(row.caller);
      await expect(list[i]).toContainText(row.called[0]);
    }
  });

  test('COMPOSE marks each replayed reference old using the worked service threshold', async ({ page }) => {
    const rows = await calls();
    const services = (await read('services_list')).services as { service: string; reference_old_s: number }[];
    const age = services.find(s => s.service === service)!.reference_old_s;
    expect(age).toBeGreaterThan(0);
    const checkpoint = observe(page);
    await open(page);
    const opened = checkpoint();
    await page.keyboard.press(fkey('compose'));
    const reply = await opened('word_feed', { service, limit: 30 });
    expect(reply.transmissions).toEqual(rows);
    const panel = page.locator('[data-testid="reference-log"][data-service="afmars"]');
    await expect(panel).toHaveAttribute('aria-readonly', 'true');
    const entries = panel.getByTestId('reference-log-row');
    await expect(entries).toHaveCount(rows.length);
    for (const [i, row] of rows.entries()) {
      expect(Date.now() / 1000 - row.end).toBeGreaterThan(age);
      await expect(entries.nth(i)).toContainText(row.caller);
      await expect(entries.nth(i)).toContainText(row.amd[0]);
      await expect(entries.nth(i).getByTestId('reference-old')).toHaveText(words('reference-old'));
    }
  });
}

if (process.env.GALE_REAL_MODE === 'audit-replay') {
  test('CAPTURES keeps the second and fourth recordings in core order', async ({ page }) => {
    const capture = await read('captures_list');
    const rows = capture.captures as { start: number; channel: string; open: boolean }[];
    expect(rows).toHaveLength(4);
    expect(new Set(rows.map(row => row.start)).size).toBe(rows.length);
    await open(page);
    await page.keyboard.press(fkey('layer-station'));
    await page.keyboard.press(screenKey('CAPTURES'));
    await expect(page.getByTestId('screen-id')).toHaveText('CAPTURES');
    const second = page.getByTestId('captures-list-row-1');
    const fourth = page.getByTestId('captures-list-row-3');
    for (const [i, item] of [[1, second], [3, fourth]] as const) {
      expect(rows[i].open).toBe(false);
      expect(rows[i].channel).toBeTruthy();
      await expect(item).toHaveAttribute('data-id', `cap-${i}-${rows[i].start}`);
      await expect(item).toContainText(rows[i].channel);
      await item.click();
      await expect(item).toHaveAttribute('aria-selected', 'true');
    }
  });
}

if (process.env.GALE_REAL_MODE === 'audit-gap') {
  test('status strip reports the real scanner gap count from the last hour', async ({ page }) => {
    const stats = (await read('station_health')).words_last_hour as { gaps: number; available: boolean };
    expect(stats.available).toBe(true);
    expect(stats.gaps).toBeGreaterThan(0);
    const feed = (await read('word_feed')).transmissions as { gaps: number }[];
    expect(feed.reduce((total, row) => total + row.gaps, 0)).toBe(stats.gaps);
    await open(page);
    const counter = page.getByTestId('st-gaps');
    await expect(counter).toBeVisible();
    await expect(counter).toHaveText(words('strip.gaps', { n: stats.gaps }));
    await counter.click();
    await expect(page.getByTestId('screen-id')).toHaveText('DETAILS');
  });
}
