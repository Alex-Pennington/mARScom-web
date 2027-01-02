// NET_TAPE on the page against a real appliance-core. A key tape goes as one sealed copy to each member, so the
// page's one question names each member with its messages, and a member with no card is named with the reason
// and never counts as done. The send is keyed, so it needs a station controller: it runs on T1's controller
// stand (tests/rt_stand.py, simulated air) and is skipped on the loopback pair. Nothing reaches a radio.
import { expect, test } from '@playwright/test';
import { act, AIR_MS, API, CONTROLLER, fkey, knowPeer, line, needsController, open, PEER, PEER_API, releaseEmcon, screenKey, SERVICE, words, yes } from './core';

test.skip(process.env.GALE_REAL_MODE === 'fresh', 'runs against a pair of stations');

const NO_CARD = 'QQ9CCC3'; // in the Station book, and no card of it is held
const NET = `N${Date.now().toString(36).toUpperCase().slice(-5)}`;

test('NET_TAPE on the page asks one question for the member with a card, and names the one without', CONTROLLER, async ({ page }) => {
  await needsController();
  await line(API, { cmd: 'training', on: 'N' });
  await releaseEmcon();
  await knowPeer();
  const booked = await line(API, { cmd: 'book_put', name: NO_CARD, kind: 'station', call: NO_CARD, service: SERVICE });
  expect(booked.ok, String(booked.error)).toBe(true);
  const own = await line(PEER_API, { cmd: 'station_card' });
  const got = await line(API, { cmd: 'card_import', text: String(own.card) });
  expect(got.ok, String(got.error)).toBe(true);
  expect((await line(API, { cmd: 'card_check', station: String(got.station), fingerprint: String(got.fingerprint) })).ok).toBe(true);

  await open(page);
  await page.keyboard.press(fkey('layer-station'));
  await page.keyboard.press(screenKey('FORMS'));
  await page.getByTestId('forms-list').getByText('NET_TAPE', { exact: true }).dblclick();
  await page.getByTestId('ff-net').fill(NET);
  await page.getByTestId('ff-members').selectOption([PEER, NO_CARD]);
  await page.getByTestId('ff-days').fill('1');
  // Handouts to a folder that does not exist: no file is written.
  await page.getByTestId('ff-handouts').selectOption('Y');
  await page.getByTestId('ff-out').fill('/nonexistent/stick');
  await page.keyboard.press(act('form-edit', 'queue'));

  const why = words('forms-open.no-card', { list: NO_CARD });
  const question = page.getByTestId('confirm');
  await expect(question).toBeFocused({ timeout: AIR_MS });
  await expect(question).toContainText(words('forms-gates.goes-to', { station: PEER, ids: '' }).trim());
  await expect(question).toContainText(why);
  await yes(page);
  await expect(page.getByTestId('form-result-title')).toHaveText(words('form-result-title.open', { action: 'net_tape' }));
  await expect(page.getByTestId('form-result')).toContainText(why);
  await expect(page.getByTestId('form-result')).toContainText(words('forms-open.no-handout', { station: PEER, why: '' }).trim());
  // The copy was keyed: it reaches the member.
  await expect.poll(async () => {
    const list = await line(PEER_API, { cmd: 'list', dir: 'in', include_processed: 'Y', limit: '50' });
    for (const m of list.messages as { id: string }[]) {
      const msg = (await line(PEER_API, { cmd: 'get', id: m.id })).messages as { body?: string }[] | undefined;
      if (msg?.[0]?.body?.includes('SEALED TAPE') && msg[0].body.includes(NET)) return true;
    }
    return false;
  }, { timeout: AIR_MS }).toBe(true);
});

test('NET_TAPE on the page does not say done for a member the core refuses, nor for one with no card', CONTROLLER, async ({ page }) => {
  await needsController();
  await line(API, { cmd: 'training', on: 'N' });
  await releaseEmcon();
  await knowPeer();
  expect((await line(API, { cmd: 'book_put', name: NO_CARD, kind: 'station', call: NO_CARD, service: SERVICE })).ok).toBe(true);
  const services = (await line(API, { cmd: 'services_list' })).services as { service: string }[];
  const other = services.map((s) => s.service).find((s) => s !== SERVICE);
  expect(other, 'the stand needs a second service table for this test').toBeTruthy();

  await open(page);
  await page.keyboard.press(fkey('layer-station'));
  await page.keyboard.press(screenKey('FORMS'));
  await page.getByTestId('forms-list').getByText('NET_TAPE', { exact: true }).dblclick();
  await page.getByTestId('ff-net').fill(`${NET}R`);
  await page.getByTestId('ff-members').selectOption([PEER, NO_CARD]);
  await page.getByTestId('ff-days').fill('1');
  await expect(page.getByTestId('form-service')).not.toContainText(words('form-edit.service-reading'));
  // The book changes after the page read it: the core now refuses the copy to PEER (a crossing).
  expect((await line(API, { cmd: 'book_put', name: PEER, kind: 'station', call: PEER, service: other! })).ok).toBe(true);
  try {
    await page.keyboard.press(act('form-edit', 'queue'));
    await expect(page.getByTestId('form-result-title')).toHaveText(words('form-result-title.open', { action: 'net_tape' }), { timeout: AIR_MS });
    await expect(page.getByTestId('form-result')).toContainText(words('forms-open.not-done', { list: `${PEER}: ` }).trim());
    await expect(page.getByTestId('form-result')).toContainText(words('forms-open.no-card', { list: NO_CARD }));
    await expect(page.getByTestId('confirm')).toHaveCount(0); // nothing was written, so nothing is keyed
  } finally {
    await knowPeer();
  }
});
