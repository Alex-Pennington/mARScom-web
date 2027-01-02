/** MSG-SEARCH on the real core: serial, DTG and each filter find what the core's own search finds. */
import { expect, test } from '@playwright/test';
import { actionId, API, delivered, fkey, line, ME, open, PEER_API, releaseEmcon } from './core';

type Row = { id: string; serial?: string; dtg?: string };
const search = async (req: Record<string, string>) =>
  ((await line(API, { cmd: 'search', limit: '200', ...req })).messages as Row[]).map((m) => m.id);

test('SEARCH: by serial, by DTG and by each filter, as the core answers', async ({ page }) => {
  await releaseEmcon();
  const done = await delivered(PEER_API, API, { routing: ME, to: ME, subj: 'T1 SEARCH DONE', remarks: 'PRACTICE' });
  const left = await delivered(PEER_API, API, { routing: ME, to: ME, subj: 'T1 SEARCH LEFT', remarks: 'PRACTICE' });
  expect(await line(API, { cmd: 'mark', id: done, state: 'processed' })).toMatchObject({ ok: true });
  const row = ((await line(API, { cmd: 'get', id: done })).inbox as Row[])[0]!;
  await open(page);
  await page.keyboard.press(fkey('search'));
  // On MAIN the same key opens DETAILS: wait for SEARCH before its button is used.
  await expect(page.getByTestId('screen-id')).toHaveText('MSG-SEARCH');
  const shown = () => page.getByTestId('search').locator('[data-id]').evaluateAll((els) => els.map((e) => e.getAttribute('data-id')));
  const newSearch = () => page.getByTestId(actionId('msg-search', 'newSearch')).click();
  for (const [key, value] of [['serial', row.serial!], ['dtg', row.dtg!]] as const) {
    expect(value, `the row has its ${key}`).toBeTruthy();
    await newSearch();
    await page.getByTestId(`s-${key}`).fill(value);
    await page.getByTestId(`s-${key}`).press('Enter');
    const want = await search({ [key]: value });
    expect(want).toContain(done);
    await expect.poll(shown).toEqual(want);
  }
  for (const filter of ['processed', 'unprocessed', 'delivered']) {
    await newSearch();
    await page.getByTestId(`s-f-${filter}`).check();
    await page.getByTestId(`s-f-${filter}`).press('Enter');
    const want = await search({ filters: filter });
    if (filter === 'processed') expect(want).toContain(done);
    if (filter === 'unprocessed') {
      expect(want).toContain(left);
      expect(want).not.toContain(done);
    }
    await expect.poll(shown).toEqual(want);
    await page.getByTestId(`s-f-${filter}`).uncheck();
  }
});
