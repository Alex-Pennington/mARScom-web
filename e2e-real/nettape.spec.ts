// NET_TAPE on the page against a real appliance-core: a member who gets no key tape is named with the reason, and
// the page never says done for a copy that did not go. The copies that are written wait in the OUTBOX for the
// operator's y; nothing is keyed here. The form takes the traffic gate, so it needs a station controller: it runs on
// T1's controller stand (tests/rt_stand.py, simulated air) and is skipped on the loopback pair. Nothing reaches a radio.
import { expect, test } from '@playwright/test';
import { act, AIR_MS, API, CONTROLLER, fkey, knowPeer, line, needsController, open, PEER, PEER_API, releaseEmcon, screenKey, SERVICE, words } from './core';

test.skip(process.env.GALE_REAL_MODE === 'fresh', 'runs against a pair of stations');

const NO_CARD = 'QQ9CCC3'; // in the Station book, and no card of it is held
const NET = `N${Date.now().toString(36).toUpperCase().slice(-5)}`;

test('NET_TAPE on the page names the member without a card and the handout file not written, and does not say done', CONTROLLER, async ({ page }) => {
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

  await expect(page.getByTestId('form-result-title')).toHaveText(words('form-result-title.open', { action: 'net_tape' }), { timeout: AIR_MS });
  const result = page.getByTestId('form-result');
  await expect(result).toContainText(words('forms-open.no-card', { list: NO_CARD }));
  await expect(result).toContainText(words('forms-open.no-handout', { station: PEER, why: '' }).trim());
  // The member with a card: his copy is written and waits for the operator's y. No question, nothing keyed.
  await expect(result).toContainText(words('forms-open.written', { ids: '' }).split(':')[0]);
  await expect(page.getByTestId('confirm')).toHaveCount(0);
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
    await expect(page.getByTestId('confirm')).toHaveCount(0);
  } finally {
    await knowPeer();
  }
});
