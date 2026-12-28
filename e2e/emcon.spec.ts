// SETTINGS e, radio silence (EMCON), against the stub core (the core's docs/api.md, "emcon" and "standing_prepare,
// standing_off": EMCON turned on turns every mode off). The grants are given on their own screens, each with its
// own keyboard y: machine mode on BBS-SETUP, routing on BBS-ROUTES. Then SETTINGS e and y: the status strip and
// SETTINGS read radio silence ON, and BBS-SETUP's standing grants line reads none. e and y again: radio silence off,
// and no grant comes back. tools/emcon_leg.py walks the same keys on each station in choice 6; tools/agent_walk.py
// t1 --emcon walks them on the real core first.
import { expect, test } from '@playwright/test';
import { openByRail, openStub, releaseEmcon, stubCalls, yes } from './helpers';
import { expectEntry, expectHolds, words } from './sheet';

const help = (page: import('@playwright/test').Page) => page.getByTestId('help-line');
type Stub = { __galeStub: { core: { status(): { emcon: boolean }; standing: Set<string>; calls: { cmd: string; on?: string; confirm?: string }[] } } };
const standing = (page: import('@playwright/test').Page) => page.evaluate(() => [...(window as unknown as Stub).__galeStub.core.standing].sort());
/** The emcon calls with an `on`: the question a release asks reads N?, the y to it N. */
const emconCalls = (page: import('@playwright/test').Page) =>
  page.evaluate(() => (window as unknown as Stub).__galeStub.core.calls.filter((c) => c.cmd === 'emcon' && c.on).map((c) => (c.on === 'N' && !c.confirm ? 'N?' : c.on)));

test('F11 enters EMCON in Operate, blocks NOW in Station and requires y to leave', async ({ page }) => {
  await openStub(page, '&resends=1');
  await page.keyboard.press('F2');
  await expect(page.getByTestId('screen-id')).toHaveText('MSG-COMPOSE');
  await page.keyboard.press('F11');
  await expectEntry(page.getByTestId('st-emcon'), 'strip.emcon-on');
  await expect(page.getByTestId('screen-id')).toHaveText('MSG-COMPOSE');
  await page.keyboard.press('F10');
  await page.keyboard.press('F8');
  await page.keyboard.press('e');
  await page.getByTestId('resends-row-0').click();
  await page.keyboard.press('s');
  await expectHolds(help(page), 'resends-acts.emcon-now');
  await expect(page.getByTestId('confirm')).toHaveCount(0);
  expect(await emconCalls(page)).toEqual(['Y']);
  for (const cmd of ['parts_queue_send', 'key_prepare', 'key_confirm']) expect(await stubCalls(page, cmd)).toBe(0);
  await page.keyboard.press('F11');
  await expect(page.getByTestId('confirm')).toContainText(words('act.emcon.off.ask'));
  expect(await emconCalls(page)).toEqual(['Y', 'N?']);
  expect(await page.evaluate(() => (window as unknown as Stub).__galeStub.core.status().emcon)).toBe(true);
  await yes(page, { id: 'act.emcon.off.ask' });
  await expectEntry(page.getByTestId('st-emcon'), 'strip.emcon-off');
  expect(await emconCalls(page)).toEqual(['Y', 'N?', 'N']);
  expect(await page.evaluate(() => (window as unknown as Stub).__galeStub.core.status().emcon)).toBe(false);
});

test('SETTINGS e: radio silence ON revokes every standing grant, shown on screen; OFF grants none back; each asked with y', async ({ page }) => {
  await openStub(page);
  await page.keyboard.press('F8');
  // Machine mode, granted on BBS-SETUP with its y.
  await openByRail(page, 'BBS-SETUP');
  await expect(page.getByTestId('bbs-val-machine_mode')).toHaveText(words('bbs-value.off'));
  await page.getByTestId('bbs-row-machine_mode').dblclick();
  await page.getByTestId('action-s').click();
  await yes(page, { id: 'bbs-acts.mm-question' });
  await expectHolds(help(page), 'confirm.granted', { what: words('confirm.standing-grant-for', { mode: 'machine' }) });
  // Routing, granted on BBS-ROUTES with its y.
  await openByRail(page, 'BBS-ROUTES');
  await expectEntry(page.getByTestId('routes-routing'), 'bbs-value.off');
  await page.keyboard.press('o');
  await yes(page, { id: 'bbs-acts.ron-question' });
  await expectHolds(help(page), 'confirm.granted', { what: words('confirm.standing-grant-for', { mode: 'routing' }) });
  await expectHolds(page.getByTestId('routes-standing'), 'mode.machine');
  await expectHolds(page.getByTestId('routes-standing'), 'mode.routing');
  expect(await standing(page)).toEqual(['machine', 'routing']);

  // SETTINGS e: asked first; nothing is sent before the y.
  await openByRail(page, 'SETTINGS');
  await expect(page.getByTestId('screen-id')).toHaveText('SETTINGS');
  await expect(page.getByTestId('settings-emcon')).toContainText(words('settings-emcon.before') + words('settings-emcon.off'));
  await expectEntry(page.getByTestId('st-emcon'), 'strip.emcon-off');
  await page.keyboard.press('e');
  await expect(page.locator('[data-testid="confirm-line"][data-text-id="act.emcon.on.l2"]')).toHaveText(words('act.emcon.on.l2'));
  expect(await emconCalls(page)).toEqual([]);
  await yes(page, { id: 'act.emcon.on.ask' });
  await expectEntry(help(page), 'act.emcon.on.done');
  await expect(page.getByTestId('settings-emcon')).toContainText(words('settings-emcon.before') + words('settings-emcon.on'));
  await expectEntry(page.getByTestId('st-emcon'), 'strip.emcon-on');
  expect(await standing(page)).toEqual([]);
  // The grants on screen, by service: none.
  await openByRail(page, 'BBS-SETUP');
  await expect(page.getByTestId('bbs-standing')).toHaveText(words('bbs-standing') + words('keying.none'));

  // e again: radio silence off, asked with y; no grant comes back.
  await openByRail(page, 'SETTINGS');
  await page.keyboard.press('e');
  await yes(page, { id: 'act.emcon.off.ask' });
  await expect(page.getByTestId('settings-emcon')).toContainText(words('settings-emcon.before') + words('settings-emcon.off'));
  await expectEntry(page.getByTestId('st-emcon'), 'strip.emcon-off');
  expect(await emconCalls(page)).toEqual(['Y', 'N?', 'N']);
  expect(await standing(page)).toEqual([]);
  await openByRail(page, 'BBS-SETUP');
  await expect(page.getByTestId('bbs-standing')).toHaveText(words('bbs-standing') + words('keying.none'));
});

for (const row of ['en', 'ste']) {
  test(`Practice traffic (new:${row}): F11 warns that the real station is not silent, and the warning is whole`, async ({ page }) => {
    await openStub(page, `&profile=new&lang=${row}`);
    await expect(page.locator('html')).toHaveAttribute('lang', row);
    await page.evaluate(() => (window as unknown as { __galeStub: { core: { handle(r: object): unknown } } }).__galeStub.core.handle({ cmd: 'training', on: 'Y' }));
    await expect(page.getByTestId('training-band')).toBeVisible();
    await expect(page.getByTestId('st-emcon')).toHaveAttribute('data-text-id', 'strip.emcon-off-practice');
    await page.keyboard.press('F11');
    await expect(help(page)).toHaveAttribute('data-text-id', 'practice-emcon.done-off');
    await expect(help(page)).toContainText('F11');
    expect(await help(page).evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
    await expect(page.getByTestId('st-emcon')).toHaveAttribute('data-text-id', 'strip.emcon-on-practice');
  });
}

for (const row of ['en', 'ste']) {
  test(`Practice traffic (new:${row}): the TRAINING words and the F11 and e help are whole`, async ({ page }) => {
    await openStub(page, `&profile=new&lang=${row}`);
    await expect(page.locator('html')).toHaveAttribute('lang', row);
    const whole = async () => expect(await help(page).evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
    await page.keyboard.press('F8');
    await openByRail(page, 'TRAINING');
    await expect(help(page)).toHaveAttribute('data-text-id', 'screen-TRAINING.help');
    await whole();
    await page.getByTestId('action-t').hover();
    await expect(help(page)).toContainText('(EMCON)');
    await whole();
    await page.mouse.move(0, 0);
    await page.keyboard.press('t');
    await expect(page.getByTestId('confirm')).toContainText('(EMCON)');
    await yes(page, { id: 'training-ask.on.ask' });
    await expect(page.getByTestId('training-band')).toBeVisible();
    await whole();
    await page.keyboard.press('F10');
    await page.getByTestId('fkey-F11').hover();
    await expect(help(page)).toHaveAttribute('data-text-id', 'practice-help.f11');
    await whole();
    await openByRail(page, 'SETTINGS');
    await page.getByTestId('action-e').hover();
    await expect(help(page)).toHaveAttribute('data-text-id', 'practice-help.emcon-on');
    await whole();
  });
}

for (const row of ['en', 'ste']) {
  test(`a start of the station (new:${row}): EMCON is on and says why, nothing opens; F11 shows what waits; n, Esc and a click keep it on; changed facts are asked again`, async ({ page }) => {
    await openStub(page, `&profile=new&lang=${row}`, 'as-started');
    const strip = page.getByTestId('st-emcon');
    const emcon = () => page.evaluate(() => (window as unknown as Stub).__galeStub.core.status().emcon);
    await expect(strip).toHaveAttribute('data-text-id', 'strip.emcon-on-restart');
    await expect(page.getByTestId('confirm')).toHaveCount(0);
    expect(await page.getByTestId('frame').evaluate((e) => e.scrollWidth <= e.clientWidth && e.scrollHeight <= e.clientHeight)).toBe(true);
    await strip.hover();
    await expect(page.getByTestId('help-line')).toHaveAttribute('data-text-id', 'strip.emcon.help-restart');
    expect(await help(page).evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
    const q = page.getByTestId('confirm');
    for (const no of ['n', 'Escape', 'Enter']) {
      await page.keyboard.press('F11');
      await expect(q.locator('[data-text-id="act.emcon.off.ask"]')).toBeVisible();
      await page.keyboard.press(no);
      await expect(q).toHaveCount(0);
      expect(await emcon()).toBe(true);
    }
    await page.keyboard.press('F11');
    await page.getByTestId('confirm-yes').click();
    expect(await emcon()).toBe(true);
    // Machine mode came on while the question was read: the y releases nothing, and the new facts are asked.
    await page.evaluate(() => { (window as unknown as { __galeStub: { core: { bbs: { machine_mode: boolean } } } }).__galeStub.core.bbs.machine_mode = true; });
    await page.waitForTimeout(400);
    await page.keyboard.press('y');
    await expect(q.locator('[data-text-id="act.emcon.off.changed"]')).toBeVisible();
    await expect(q.locator('[data-text-id="act.emcon.off.modes"]')).toBeVisible();
    expect(await emcon()).toBe(true);
    expect(await q.evaluate((e) => e.scrollHeight <= e.clientHeight && e.scrollWidth <= e.clientWidth)).toBe(true);
    if (process.env.GALE_EMCON_SHOT) await page.screenshot({ path: `${process.env.GALE_EMCON_SHOT}-${row}.png` });
    await page.keyboard.press('Escape');
    await expect(q).toHaveCount(0);
    await releaseEmcon(page);
    expect(await emcon()).toBe(false);
  });
}
