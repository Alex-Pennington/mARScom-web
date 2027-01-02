/**
 * The service and the addressee that the operator chose, for an address that the station book does not hold. The
 * book's own service is proved on the stand by mARScom-station tests/rt_services.py, forwarding by w3-bbs.spec.ts.
 * Under EMCON, so the core holds what the page queued and nothing is keyed.
 */
import { expect, test } from '@playwright/test';
import { act, AIR_MS, API, compose, CONTROLLER, ids, line, needsController, releaseEmcon, SERVICE, words, wordsLike } from './core';

/** A made-up call with a Q prefix, which is never issued. */
const UNLISTED = 'QQ9ZZZ9';

test('Compose to an address the book does not hold: refused until a service is picked, then queued in that one', CONTROLLER, async ({ page }) => {
  await needsController(); // without a station controller the page refuses every send
  await releaseEmcon();
  const held = await ids(API, 'out');
  const added = async () => (await ids(API, 'out')).filter((id) => !held.includes(id));
  await line(API, { cmd: 'emcon', on: 'Y' });
  try {
    await compose(page);
    await page.getByTestId('f-to_station').fill(UNLISTED);
    await page.getByTestId('f-subject').fill('T1 ROUTE');
    await page.getByTestId('f-text').fill('PRACTICE');
    const pick = page.getByTestId('f-service');
    await expect(pick).toBeVisible();
    // core docs/api.md, Services: "An address the book does not hold takes the `service` the operator picks at
    // compose." Fails without the pick's setPicked (src/screens/Compose.tsx).
    await page.keyboard.press(act('compose', 'send'));
    await expect(page.getByTestId('help-line')).toContainText(wordsLike('compose-say-pick-service'));
    expect(await added()).toEqual([]);
    const other = (await pick.locator('option').evaluateAll((o) => o.map((x) => (x as HTMLOptionElement).value)))
      .find((v) => v && v !== SERVICE);
    expect(other, 'the stand works a second service').toBeTruthy();
    await pick.selectOption(other!);
    await page.keyboard.press(act('compose', 'send'));
    await expect.poll(async () => (await added()).length).toBe(1);
    const [id] = await added();
    await expect(page.getByTestId('help-line')).toContainText(words('confirm.wait-emcon', { ids: id! }), { timeout: AIR_MS });
    const got = ((await line(API, { cmd: 'get', id: id! })).messages as { to?: string; service?: string }[])[0]!;
    expect(got).toMatchObject({ to: UNLISTED, service: other });
  } finally {
    for (const id of await added()) await line(API, { cmd: 'cancel', id });
    await releaseEmcon();
  }
});
