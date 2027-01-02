import { expect, test, type Page } from '@playwright/test';
import { key, pinProfile } from '../e2e/sheet';
import { act, actionId, expectGuide, fkey, open, screenKey, words } from './core';
import { tid } from '../src/testid';
import { observe, read } from './replies';

test.skip(process.env.GALE_REAL_MODE !== 'pair', 'disposable loopback pair only');

// Local replies can arrive before Playwright polls. Observe the pending label without delaying the core.
async function watchPending(page: Page, id: string) {
  const seen = await page.evaluateHandle(testId => {
    const texts: string[] = [];
    const observer = new MutationObserver(() => {
      const node = document.querySelector(`[data-testid="${testId}"]`);
      if (node) texts.push(node.textContent ?? '');
    });
    observer.observe(document.body, { childList: true, subtree: true });
    return { observer, texts };
  }, id);
  return async (label: string) => {
    const texts = await seen.evaluate(({ observer, texts }) => { observer.disconnect(); return texts; });
    await seen.dispose();
    expect(texts, id).toContain(label);
    await expect(page.getByTestId(id)).toHaveCount(0);
  };
}

test('GUIDE opens the selected card, renders the core index and closes reference frames', async ({ page }) => {
  const checkpoint = observe(page);
  await open(page);
  await page.keyboard.press(fkey('layer-station'));
  const loading = await watchPending(page, 'guide-reading');
  const opening = checkpoint();
  await page.keyboard.press(fkey('guide'));
  const main = (await opening('guide_help', { screen: 'MAIN' })).page as { see: string[] };
  await expect(page.getByTestId('guide-page')).toHaveAttribute('data-page', 'MAIN');
  await loading(words('guide-reading'));
  await expect(page.getByTestId('guide-topic-screen')).toHaveAttribute('aria-selected', 'true');
  const related = page.getByTestId('guide-see');
  await expect(related.getByRole('button')).toHaveText(main.see.map((id, i) => words('guide-see.chip', { n: i + 1, id })));
  const selected = checkpoint();
  await related.getByTestId('guide-see-EMCON').click();
  const opened = await selected('guide_get', { id: 'EMCON' });
  expect(opened.found).toBe(true);
  await expect(page.getByTestId('guide-opened')).toHaveText(words('guide-opened', { id: 'EMCON' }));
  await expect(page.getByTestId('guide-page')).toHaveAttribute('data-page', 'EMCON');
  await expectGuide(page, opened.page);
  await page.keyboard.press(act('guide', 'back-page'));
  await expect(page.getByTestId('guide-opened')).toHaveCount(0);

  const original = await read('guide_page_get', { id: 'MAIN' });
  const editing = checkpoint();
  await page.keyboard.press(act('guide', 'edit'));
  expect((await editing('guide_page_get', { id: 'MAIN' })).text).toBe(original.text);
  const editor = page.getByTestId('guide-editor');
  await expect(editor.getByTestId('guide-editor-title')).toHaveText(words('guide-editor-title', { id: 'MAIN' }));
  await expect(editor.getByRole('textbox')).toHaveValue(String(original.text));
  await editor.getByRole('textbox').fill('Unsaved local text');
  await page.getByTestId(actionId('guide', 'close-editor')).click();
  await expect(editor).toHaveCount(0);
  expect((await read('guide_page_get', { id: 'MAIN' })).text).toBe(original.text);

  for (const [action, file] of [['nifog', 'NIFOG-2.02-2025-01.pdf'], ['auxfog', 'AUXFOG-1.1.pdf']]) {
    const path = '/references/' + file;
    const response = page.waitForResponse(r => new URL(r.url()).pathname === path);
    await page.keyboard.press(act('guide', action));
    const frame = page.getByTestId('guide-document');
    await expect(frame).toHaveAttribute('src', path);
    await expect(frame).toHaveAttribute('title', file);
    const served = await response;
    // The offline distribution omits the PDFs. Check the request and return path, never claim a PDF on a 404.
    if (served.ok()) expect(served.headers()['content-type']).toContain('application/pdf');
    else expect(served.status()).toBe(404);
    await page.keyboard.press(act('guide', 'back-page'));
    await expect(frame).toHaveCount(0);
    await expectGuide(page, main);
  }

  await page.getByTestId('guide-topic-start').click();
  const steps = (await opening('guide_start')).steps as { id: string; done: boolean; title: string }[];
  const walk = page.getByTestId('guide-steps');
  await expect(walk.getByTestId('guide-steps-cell-done')).toHaveText(steps.map(s => words(s.done ? 'guide-steps.done' : 'guide-steps.open')));
  await expect(walk.getByTestId('guide-step-SETUP')).toContainText(steps.find(s => s.id === 'SETUP')!.title);
  await expect(walk.getByTestId('guide-step-KEYS')).toContainText(steps.find(s => s.id === 'KEYS')!.title);
  const listing = checkpoint();
  await page.getByTestId('guide-topic-contents').click();
  const pages = (await listing('guide_list')).pages as { id: string; title: string }[];
  const contents = page.getByTestId('guide-contents');
  await expect(contents.getByTestId('guide-contents-cell-page')).toHaveText(pages.map(p => p.id));
  for (const id of ['FORM-KEY_OPEN', 'MSG-INBOX', 'TYPE-FREE_FORM']) {
    const item = contents.getByTestId(tid('guide-entry-' + id));
    await expect(item).toContainText(pages.find(p => p.id === id)!.title);
    const choose = checkpoint();
    await item.dblclick();
    const card = await choose('guide_get', { id });
    await expect(page.getByTestId('guide-page')).toHaveAttribute('data-page', id);
    await expectGuide(page, card.page);
    await page.keyboard.press(act('guide', 'back-page'));
    await expect(contents).toBeVisible();
  }
});

test('GUIDE distinguishes a missing screen mapping from an absent linked page', async ({ page }) => {
  const id = 'GW-STATION';
  const checkpoint = observe(page);
  const original = await read('guide_page_get', { id });
  expect(original.origin).toBe('built in');
  const text = String(original.text).replace(/^SCREENS .*$/m, 'SCREENS GW-STATION').replace(/^SEE .*$/m, 'SEE TEST-MISSING');
  const missing = await read('guide_get', { id: 'TEST-MISSING' });
  expect(missing.found).toBe(false);
  try {
    await read('guide_page_put', { text });
    const fallback = await read('guide_help', { screen: 'STATION' });
    expect(fallback).toMatchObject({ found: false, page: { id: 'MAIN' } });
    await open(page);
    await page.keyboard.press(fkey('layer-station'));
    await page.keyboard.press(screenKey('STATION'));
    await expect(page.getByTestId('screen-id')).toHaveText('STATION');
    const opening = checkpoint();
    await page.keyboard.press(fkey('guide'));
    expect((await opening('guide_help', { screen: 'STATION' })).found).toBe(false);
    await expect(page.getByTestId('guide-not-found')).toHaveText(words('guide-not-found.screen', { core: 'STATION', page: 'MAIN' }));
    await expectGuide(page, fallback.page);
    await page.getByTestId('guide-topic-contents').click();
    await page.getByTestId('guide-entry-GW-STATION').dblclick();
    const link = checkpoint();
    await page.getByTestId('guide-see-TEST-MISSING').click();
    expect((await link('guide_get', { id: 'TEST-MISSING' })).found).toBe(false);
    await expect(page.getByTestId('guide-error')).toHaveText(words('guide-error.no-page', { id: 'TEST-MISSING' }));
    await expect(page.getByTestId('guide-page')).toHaveCount(0);
    await page.keyboard.press(act('guide', 'back-page'));
    await expect(page.getByTestId('guide-error')).toHaveCount(0);
    await expect(page.getByTestId('guide-page')).toHaveAttribute('data-page', id);
  } finally {
    await read('guide_page_reset', { id });
    expect((await read('guide_page_get', { id })).text).toBe(original.text);
    expect((await read('guide_help', { screen: 'STATION' })).found).toBe(true);
  }
});

test('GUIDE labels an English fallback only when the core reports it', async ({ page }) => {
  const checkpoint = observe(page);
  const setting = (await read('settings_list')).settings as { key: string; value: string }[];
  const profile = setting.find(s => s.key === 'screen-profile')!;
  expect(profile.value).toBe('new:en');
  try {
    await read('settings_set', { key: profile.key, value: 'new:ste' });
    pinProfile('new', 'ste');
    await open(page);
    const opening = checkpoint();
    await page.keyboard.press(fkey('guide'));
    expect(await opening('guide_help', { screen: 'MAIN' })).toMatchObject({ language: 'ste', fallback: false });
    const note = page.getByTestId('guide-served');
    await expect(page.getByTestId('guide-page')).toHaveAttribute('data-page', 'MAIN');
    await expect(note).toHaveCount(0);
    await page.getByTestId('guide-topic-contents').click();
    const selected = checkpoint();
    await page.getByTestId('guide-entry-FORM-SETUP').dblclick();
    expect(await selected('guide_get', { id: 'FORM-SETUP' })).toMatchObject({ language: 'en', fallback: true, stale: false });
    await expect(note).toHaveText(words('guide-served.fallback'));
    await page.getByTestId('guide-topic-screen').click();
    await expect(page.getByTestId('guide-page')).toHaveAttribute('data-page', 'MAIN');
    await expect(note).toHaveCount(0);
  } finally {
    pinProfile(null);
    await read('settings_set', { key: profile.key, value: profile.value });
    expect((await read('guide_help', { screen: 'MAIN' })).language).toBe('en');
  }
});

// The ordinary pair has no help unit. To test the distinct unreachable response,
// set GALE_EXPECT_UNREACHABLE_HELP=1 for this spec and start the scratch pair with
// --help-unit alpha-99 --help-runner 127.0.0.1:PORT using a closed local port.
test('GUIDE Ask keeps the question and labels the actual help failure without inventing an answer', async ({ page }) => {
  const checkpoint = observe(page);
  await open(page);
  await page.keyboard.press(fkey('guide'));
  await page.getByTestId('guide-topic-ask').click();
  await expect(page.getByTestId('guide-ask-prompt')).toHaveText(words('guide-ask.prompt'));
  const input = page.getByTestId('guide-ask-input');
  await expect(input).toHaveAccessibleName(words('guide-ask.input-label'));
  await input.fill('   ');
  await input.press(act('guide', 'ask-send'));
  await expect(page.getByTestId('guide-ask-turns')).toHaveCount(0);

  const question = 'How can I open the guide index?';
  await input.fill('  ' + question + '  ');
  const pending = await watchPending(page, 'guide-ask-waiting');
  const unreachable = process.env.GALE_EXPECT_UNREACHABLE_HELP === '1';
  const asking = checkpoint();
  await input.press(act('guide', 'ask-send'));
  const reply = await asking('help_ask', { question }, unreachable);
  const turns = page.getByTestId('guide-ask-turns');
  const turn = turns.getByTestId('guide-ask-turn');
  await expect(turn).toHaveCount(1);
  const asked = turn.getByTestId('guide-ask-question');
  await expect(asked.getByTestId('guide-ask-you')).toHaveText(words('guide-ask.you'));
  await expect(asked).toHaveText(words('guide-ask.you') + ' ' + question);
  const result = turn.getByTestId('guide-ask-turn-a');
  await expect(result.getByTestId('guide-ask-help')).toHaveText(words('guide-ask.help'));
  const unavailable = result.getByTestId('guide-ask-not-reachable');
  const error = result.getByTestId('guide-ask-error');
  if (unreachable) {
    expect(reply).toMatchObject({ status: 'not-reachable', lines: [] });
    await expect(unavailable).toHaveText(words('guide-ask.not-reachable'));
    await expect(error).toHaveCount(0);
  } else {
    expect(reply.error).toContain('Ask is not installed on this station, or it is not running');
    await expect(error).toContainText(String(reply.error));
    await expect(unavailable).toHaveCount(0);
  }
  await pending(words('guide-ask.waiting'));
  await expect(input).toBeEnabled();
  await expect(input).toHaveValue('');
  await expect(page.getByTestId('guide-ask-answer')).toHaveCount(0);
  await expect(page.getByTestId('guide-ask-marks')).toHaveCount(0);
  await expect(page.getByTestId('guide-ask-choices')).toHaveCount(0);
  await expect(page.getByTestId('guide-ask-pick')).toHaveCount(0);
  await page.keyboard.press(act('guide', 'new-conversation'));
  await expect(turns).toHaveCount(0);
  await expect(input).toBeFocused();
});

test('HELP separates current actions from frame keys and preserves the original screen', async ({ page }) => {
  const startup = observe(page)();
  await open(page);
  const before = await startup('status');
  expect(before.station).toBe((await read('status')).station);
  await page.keyboard.press(act('radio-HELP-frame', 'help'));
  await expect(page.getByTestId('help-from')).toHaveText(words('help-from', { screen: words('screen-MAIN') }));
  const own = page.getByTestId('help-own');
  const guide = key('main', 'guide');
  await expect(own.getByRole('row').filter({ hasText: guide.label })).toHaveText(guide.key + guide.label);
  const frame = page.getByTestId('help-frame');
  for (const action of ['guide', 'help', 'layer']) {
    const entry = key('radio-HELP-frame', action);
    await expect(frame.getByRole('row').filter({ hasText: entry.help })).toHaveText(entry.key + entry.help);
  }
  await expect(own.getByTestId('help-own-key')).not.toContainText([key('radio-HELP-frame', 'back').key]);
  const legend = page.getByTestId('help-states');
  for (const name of ['no-radio', 'scanning', 'idle', 'no-data', 'hold', 'incoming']) {
    const label = words(`help-state.${name}.word`).toUpperCase();
    const description = words(`help-state.${name}`);
    await expect(legend.getByRole('row').filter({ hasText: description })).toHaveText(label + description);
  }
  await page.keyboard.press(act('radio-HELP', 'back'));
  await expect(page.getByTestId('screen-id')).toHaveText('MAIN');
  await expect(legend).toHaveCount(0);
  const after = await read('status');
  expect(after).toMatchObject({ station: before.station, emcon: before.emcon });
});
