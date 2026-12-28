// Spec section 8 walk: a first-time member sends one message from power-on, using only the
// Operate layer, in under 10 keystrokes beyond typing the text, with no guide page opened.
//
// Counting. Every key goes through press(), which counts it. The member's words (To,
// Subject, Text) go through typeText(), which is not counted: that is "typing the text".
// Tab between fields, the send key and the confirm's y are keystrokes and are counted.
// The send is protected (it queues traffic for the air), so it takes a trusted keyboard y,
// and the y is one of the counted keys. The spec says "under 10", so the test fails at 10.
//
// The same walk also walks the MARSCOMAP review tasks (a to h, below the section 8 tests) and writes what it
// took: keys, screens and what was read on screen (task-walk.ts). Test 1 is task b, recorded as it runs.
import { sheet } from '../src/sheet';
import { PlaywrightUI } from '../e2e-roundtrip/station';
import { expect, test } from '@playwright/test';
import { openStub, releaseEmcon, stubCalls } from './helpers';
import { TEST_LANG, expectEntry, langUnderTest, pinnedQuery, pinProfile, PROFILES, upTo, words, wordsInDefaultLang } from './sheet';
import { firstStart, practice, ask, readMessage, sendMessage, receipt, link, silence, heard, loadKey, setting } from './lesson-walks';
import { TaskWalk, walkFailed, writeRecord } from './task-walk';

// A task whose test failed is marked so, and the record then goes to test-results only (task-walk.ts).
test.afterEach(({}, info) => {
  walkFailed(info.status !== info.expectedStatus ? (info.error?.message ?? info.status ?? 'failed').split('\n')[0] : null);
});

const BUDGET = 9; // "under 10 keystrokes" (gale-web-screens.md v1.1, section 8)

// The walk runs per profile (ui-review PLAN.md, Task 2.5; new is the one profile): its tests are pinned to it
// (pinProfile), so their words come from its sheet and the stub draws it (?profile=), and it writes its own
// record, walk-tasks.<profile>.{md,json}.
// And once in the test language (#166, tests/make_test_lang.py): the same walk in words that are
// not English, with a language that leaves some entries out. It writes no record in docs (the record is of the shipped
// profiles' English); the walk must pass in it, which proves a second language the core row names can be walked.
// And once in STE (#165), the first shipped second language: the same walk in Simplified Technical English.
const RUNS: { prof: (typeof PROFILES)[number]; lang: string | null }[] = [...PROFILES.map((prof) => ({ prof, lang: null })), { prof: 'new', lang: TEST_LANG }, { prof: 'new', lang: 'ste' }];
for (const { prof, lang } of RUNS) {
test.describe(lang ? `profile ${prof} in language ${lang}` : `profile ${prof}`, () => {
  test.beforeEach(() => pinProfile(prof, lang ?? 'en'));
  test.afterAll(() => pinProfile(null));

  test('first-time member sends one message in the Operate layer, under 10 keystrokes', async ({ page }) => {
    const w = new TaskWalk(new PlaywrightUI(page), 'b');
    const pressed = w.rec.keyList;

    // Record any guide page and any Station layer seen during the walk.
    await page.addInitScript(() => {
      const w = window as unknown as { __walk: { guide: boolean; station: boolean } };
      w.__walk = { guide: false, station: false };
      new MutationObserver(() => {
        if (document.querySelector('[data-testid="screen-guide"]')) w.__walk.guide = true;
        if (document.querySelector('[data-testid="layer"]')?.getAttribute('data-text-id') === 'layer.station') w.__walk.station = true;
      }).observe(document, { subtree: true, childList: true, characterData: true });
    });

    await openStub(page); // power-on of a box that has its call (AAM491): the start screen
    await expect(page.getByTestId('screen-first-run')).toHaveCount(0);
    await expectEntry(page.getByTestId('layer'), 'layer.operate');
    await sendMessage(w);
    expect(await stubCalls(page, 'compose_send')).toBe(1);

    const walk = await page.evaluate(() => (window as unknown as { __walk: { guide: boolean; station: boolean } }).__walk);
    expect(walk.guide, 'no guide page opened').toBe(false);
    expect(walk.station, 'Operate layer only').toBe(false);
    expect(await stubCalls(page, 'guide_help')).toBe(0);
    expect(pressed).not.toContain(sheet().keys.fkeys['layer-station'].key);
    console.log(`walk keystrokes beyond the text: ${pressed.length} (${pressed.join(', ')})`);
    expect(pressed.length).toBeLessThanOrEqual(BUDGET);
  });

  // Coordinator ruling on W1, point 8: a fresh box runs through SETUP, then sends one message.
  // SETUP's keys are counted on their own; the send keeps its own budget of under 10.
  test('a fresh box: SETUP, then one message sent in the Operate layer', async ({ page }) => {
    const setupKeys: string[] = [];
    const sendKeys: string[] = [];
    const press = async (into: string[], key: string) => {
      into.push(key);
      await page.keyboard.press(key);
    };
    await page.goto(`/?stub=1&fresh=1${pinnedQuery()}`);
    await expect(page.getByTestId('screen-first-run')).toBeVisible();
    await expect(page.getByTestId('setup-f-call')).toBeFocused();
    await page.keyboard.type('aam497');
    await expect(page.getByTestId('setup-f-call')).toHaveValue('AAM497');
    await press(setupKeys, 'Enter');
    // No call is set yet, so the core refuses settings_list and the screens draw the default language.
    await expect(page.getByTestId('confirm-title')).toHaveText(wordsInDefaultLang('setup-ask.title', { call: 'AAM497' }));
    await page.waitForTimeout(400);
    await press(setupKeys, 'y');
    // N6: the fingerprint stays on STATION until the member moves on.
    await expect(page.getByTestId('screen-STATION')).toBeVisible({ timeout: 5000 });
    await expect(page.getByTestId('station')).toHaveText('AAM497');
    await expect(page.getByTestId('station-fingerprint')).toHaveText('PRAC TICE FING ERPR');
    await page.waitForTimeout(1500); // it stays: nothing moves it on
    await expect(page.getByTestId('screen-STATION')).toBeVisible();
    await press(setupKeys, 'Enter');
    await expect(page.getByTestId('screen-MAIN')).toBeVisible();
    expect(await stubCalls(page, 'form_submit')).toBe(1);
    // With the call set the core answers settings_list: App reads the screen-profile row and draws the language.
    await expect(page.locator('html')).toHaveAttribute('lang', langUnderTest(), { timeout: 15_000 });

    // The station started in EMCON: its release is a step of its own (F11, then y to what waits), before the send.
    await releaseEmcon(page);
    await press(sendKeys, 'F2');
    await expect(page.getByTestId('f-to_station')).toBeFocused();
    await page.keyboard.type('AAM492');
    await press(sendKeys, 'Tab');
    await page.keyboard.type('NET CHECK-IN');
    await press(sendKeys, 'Tab');
    await page.keyboard.type('ALL WELL HERE');
    // The form first (compose_form): a send before it comes is "still loading", which a loaded host can hit.
    await expect(page.getByTestId('shown-routing')).toBeVisible();
    await expect(page.getByTestId('shown')).toHaveAttribute('data-lists', 'read');
    await press(sendKeys, 'Control+Enter');
    await expect(page.getByTestId('confirm').locator('[data-text-id="gate.wav-queued"]')).toHaveText(words('gate.wav-queued'));
    await page.waitForTimeout(400);
    await press(sendKeys, 'y');
    await expect(page.getByTestId('help-line')).toContainText(upTo(words('compose-note-queued', { id: 'AAM497-17', to: 'AAM492' }), ':'));
    console.log(`fresh walk: SETUP keystrokes beyond the call: ${setupKeys.length} (${setupKeys.join(', ')}); send keystrokes beyond the text: ${sendKeys.length} (${sendKeys.join(', ')})`);
    expect(sendKeys.length).toBeLessThanOrEqual(BUDGET);
    expect(await stubCalls(page, 'guide_help')).toBe(0);
  });

  // The MARSCOMAP review tasks (the review brief, Phase 1: "Extend the existing screen walk so it walks each
  // task above and records the steps taken"). Each starts at power-on on the stub, in the Operate layer, and
  // takes the shortest route by keys the screens offer; task b is test 1 above. The record goes to
  // docs/ui-review/walk-tasks.<profile>.json and .md (task-walk.ts writeRecord) after the last test. A task the screens
  // cannot finish is recorded "stopped" with where; the run fails only when a screen no longer shows what the
  // record says it showed.
  test.describe('review tasks: walked and recorded', () => {
    if (!lang || lang === 'ste') {
      for (const [id, walk] of Object.entries({ start: firstStart, practice, ask })) {
        test(id, async ({ page }) => {
          const query = id === 'start' ? '&fresh=1' : '';
          if (query) await page.goto(`/?stub=1${query}${pinnedQuery()}`);
          else await openStub(page);
          await walk(new TaskWalk(new PlaywrightUI(page), id, query));
        });
      }
    }

    test.afterAll(() => {
      console.log(`task walk record: ${writeRecord(prof, lang)}`);
    });

    test('a. read a received message', async ({ page }) => {
      const w = new TaskWalk(new PlaywrightUI(page), 'a', '');
      await openStub(page);
      await readMessage(w);
    });

    test('c. confirm a sent message arrived', async ({ page }) => {
      // ?receipts=1: one practice message already sent, whose receipt comes back from its addressee.
      const w = new TaskWalk(new PlaywrightUI(page), 'c', '&receipts=1');
      await openStub(page, '&receipts=1');
      await receipt(w);
    });

    test('d. see whether the station is linked', async ({ page }) => {
      const w = new TaskWalk(new PlaywrightUI(page), 'd', '');
      await openStub(page);
      await link(w);
    });

    test('e. turn radio silence (EMCON) on', async ({ page }) => {
      const w = new TaskWalk(new PlaywrightUI(page), 'e', '');
      await openStub(page);
      await silence(w);
    });

    test('f. find a station heard today', async ({ page }) => {
      const w = new TaskWalk(new PlaywrightUI(page), 'f', '');
      // Noon UTC today on the page's clock, so "today" (Task 1.12's HH:MMZ) never flips with the time
      // of day the walk runs at: the stub's stations were heard 15 min and 3 h before it.
      await page.clock.setFixedTime(new Date(`${new Date().toISOString().slice(0, 10)}T12:00:00Z`));
      await openStub(page);
      await heard(w);
    });

    test('g. load or replace a key, and confirm on screen that it is the one in use', async ({ page }) => {
      const w = new TaskWalk(new PlaywrightUI(page), 'g', '');
      await openStub(page);
      await loadKey(w);
    });

    test('h. change a setting, and confirm on screen that it was saved and when it takes effect', async ({ page }) => {
      const w = new TaskWalk(new PlaywrightUI(page), 'h', '');
      await openStub(page);
      await setting(w);
    });
  });
});
}

test('a changed binding in a copy of the new sheet changes the recorded action', async ({ page }) => {
  pinProfile('new', 'en');
  const original = sheet().keys;
  const copy = structuredClone(original);
  try {
    await page.setContent('<span data-testid="screen-id">KEYS</span><span data-testid="layer">Station</span><input autofocus>');
    await page.locator('input').focus();
    const walk = async () => {
      const w = new TaskWalk(new PlaywrightUI(page), 'g');
      await w.act('keys', 'load', { id: 'load-tape' });
      await w.end();
      return w.rec;
    };
    sheet().keys = copy;
    const before = await walk();
    copy.keys.load.key = 'V';
    const after = await walk();
    expect(after).not.toEqual(before);
    expect(after.steps[0]).toMatchObject({ id: 'load-tape', table: 'keys', action: 'load', key: 'V' });
    await expect(page.locator('input')).toHaveValue(before.keyList[0] + 'V');
  } finally {
    sheet().keys = original;
    pinProfile(null);
  }
});
