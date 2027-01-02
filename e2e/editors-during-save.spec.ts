import { readFileSync } from 'node:fs';
import { matchingReplies, recording } from '../tests/net-replay';
import { expect, test } from '@playwright/test';
import { yes } from './helpers';
import type { CoreRequest } from '../src/core/types';

test('DUTY keeps the next log draft on refresh', async ({ page }) => {
  const fixture = new URL('../tests/fixtures/core-637017c07a54/duty-log.jsonl', import.meta.url);
  const pairs = recording(readFileSync(fixture, 'utf8'));
  let log = 1;
  const unexpected: CoreRequest[] = [];
  let release!: () => void;
  const pending = new Promise<void>((resolve) => { release = resolve; });
  await page.routeWebSocket('ws://127.0.0.1:4101/ws', (socket) => {
    socket.onMessage(async (message) => {
      const { rid, expect_store: _store, ...request } = JSON.parse(String(message));
      const index = request.cmd === 'station_log' ? log : request.cmd === 'duty_status' ? 1 : 0;
      const reply = matchingReplies(pairs, request)[index];
      if (!reply) {
        unexpected.push(request);
        return;
      }
      if (request.cmd === 'log_add') {
        await pending;
        log++;
      }
      socket.send(JSON.stringify({ ...reply, rid }));
    });
  });
  await page.goto('/');
  await expect(page.getByTestId('station')).not.toBeEmpty();
  await page.keyboard.press('0');
  await expect(page.getByTestId('duty-on-duty')).toBeVisible();
  await page.keyboard.press('a');
  const note = page.getByTestId('duty-edit-note');
  await note.fill('PRACTICE NOTE');
  await page.getByTestId('action-Ctrl+Enter').click();
  await yes(page);

  await page.keyboard.press('a');
  await note.fill('Next draft');
  release();
  await expect(page.getByText('PRACTICE NOTE', { exact: true })).toBeVisible();
  await expect(note).toHaveValue('Next draft');
  expect(unexpected).toEqual([]);
});
