// CAPTURES with recordings that the real scanner made of the simulated receiver's signals, and their real sound.
import { expect, test } from '@playwright/test';
import { words } from './core';
import { observe } from './replies';
import { core, DECODE_MS, DIAL, frozen, help, press, recorded, restartCore, station, unitsOnly, type Row } from './units';

unitsOnly();

test.beforeAll(async () => {
  test.setTimeout(DECODE_MS + 20_000);
  await recorded();
});

test('CAPTURES lists the recordings with why, channel and decoded bursts, and the folders it read', async ({ page }) => {
  await station(page, 'CAPTURES');
  await expect(page.getByTestId('screen-CAPTURES')).toBeVisible();
  const reply = await core('captures_list');
  const rows = reply.captures as Row[];
  const decoded = rows.findIndex((c) => c.open === false && Number(c.payloads) > 0);
  const row = page.getByTestId(`captures-list-row-${decoded}`);
  await expect(row).toContainText(words('captures.trigger.after-link'));
  await expect(row).toContainText(String(rows[decoded].channel));
  await expect(row).toContainText(String(rows[decoded].source));
  await expect(row).toContainText(words('captures-list.decoded.bursts', { n: String(rows[decoded].payloads) }));
  await expect(page.getByTestId('captures-list')).toBeVisible();
  const folders = reply.folders as Row[];
  await expect(page.getByTestId('captures-folders')).toContainText(words('captures-folders'));
  await expect(page.getByTestId('captures-folder')).toHaveCount(folders.length);
  await expect(page.getByTestId('captures-folder').filter({ hasText: words('captures.folder.not-there') })).toHaveCount(folders.filter((f) => !f.there).length);
  // The recorder puts the dial in the file name. The screen must not show it.
  expect(await page.locator('body').innerText()).not.toMatch(DIAL);
});

test('CAPTURES plays the picked recording with its real sound, and stops it', async ({ page }) => {
  const checkpoint = observe(page);
  await station(page, 'CAPTURES');
  await expect(page.getByTestId('captures-list-row-0')).toBeVisible();
  await press(page, 'CAPTURES', 'play');
  await expect(help(page)).toHaveText(words('captures.pick'));
  const rows = (await core('captures_list')).captures as Row[];
  const n = rows.findIndex((c) => c.open === false && Number(c.payloads) > 0);
  await page.getByTestId(`captures-list-row-${n}`).click();
  const sound = checkpoint();
  await press(page, 'CAPTURES', 'play');
  await expect(page.getByTestId('captures-playing')).toBeVisible();
  const piece = await sound('capture_audio', { from_s: 0 });
  expect(piece).toMatchObject({ rate: 8000, channels: 1 });
  const pcm = Buffer.from(String(piece.pcm), 'base64');
  let peak = 0;
  for (let i = 0; i + 1 < pcm.length; i += 2) peak = Math.max(peak, Math.abs(pcm.readInt16LE(i)));
  expect(peak, 'the recording holds a signal, not silence').toBeGreaterThan(1000);
  await press(page, 'CAPTURES', 'stop');
  await expect(page.getByTestId('captures-playing')).toHaveCount(0);
  await expect(help(page)).toHaveText(words('radio.stopped'));
});

test('CAPTURES says why it can not name the radio when the core started again and the controller does not answer', async ({ page }) => {
  test.setTimeout(120_000);
  await station(page, 'CAPTURES');
  await expect(page.getByTestId('captures-list-row-0')).toBeVisible();
  await expect(page.getByTestId('captures-no-source')).toHaveCount(0);
  await frozen('rx', async () => {
    restartCore();
    await expect(page.getByTestId('captures-no-source')).toBeVisible({ timeout: 60_000 });
    const reply = await core('captures_list');
    expect((reply.captures as Row[])[0].source).toBeNull();
    await expect(page.getByTestId('captures-no-source')).toHaveText(words('captures-no-source.why', { why: String(reply.source_why) }));
  });
  await expect(page.getByTestId('captures-no-source')).toHaveCount(0, { timeout: 60_000 });
});
