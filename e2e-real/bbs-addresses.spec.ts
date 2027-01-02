// mARScom-apps#8: BBS-SETUP shows each address that takes a machine command, not only the station's call.
// Real appliance-core (a --loopback-pair with the Mars and Amateur service tables, no --link) and the real page
// loaded from the core. Two services are on: Mars keys with the station's call; Amateur has an identity file, and the
// test gives it one address of its own through identity_set. The addresses are read from the core's own bbs_get
// (machine_calls) and each must stand on the screen. Nothing here dials, links, tunes or sends.
import { expect, test } from '@playwright/test';
import { API, fkey, line, open, releaseEmcon, screenKey } from './core';

test.skip(process.env.GALE_REAL_MODE === 'fresh', 'runs against a loopback pair, not a fresh core');

const AMATEUR_ADDRESS = 'AAM493';

test.afterAll(async () => {
  await line(API, { cmd: 'identity_set', service: 'amateur', addresses: '' });
});

test('BBS-SETUP shows every address that takes a machine command, with two services on', async ({ page }) => {
  await releaseEmcon();
  const set = await line(API, { cmd: 'identity_set', service: 'amateur', addresses: AMATEUR_ADDRESS });
  expect(set.ok, `identity_set: ${String(set.error)}`).toBe(true);
  // What the core says takes a machine command: the station's call and the service's address, each with -CM.
  const got = await line(API, { cmd: 'bbs_get' });
  const calls = got.machine_calls as string[];
  expect(calls, 'bbs_get machine_calls from the real core').toEqual([`${String(got.machine_call)}`, `${AMATEUR_ADDRESS}${String(got.suffix)}`]);

  await open(page);
  await page.keyboard.press(fkey('layer-station'));
  await page.keyboard.press(screenKey('BBS-SETUP'));
  await expect(page.getByTestId('screen-id')).toHaveText('BBS-SETUP');
  for (const address of calls) {
    await expect(page.getByTestId('bbs-fields'), `the BBS screen shows ${address}`).toContainText(address);
  }
});
