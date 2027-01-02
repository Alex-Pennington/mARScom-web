/** COMPOSE on the real core: what a filled form shows, and the classification of a second message. */
import { expect, test } from '@playwright/test';
import { act, AIR_MS, API, compose, CONTROLLER, fkey, ids, knowPeer, line, needsController, PEER, releaseEmcon, SERVICE, words } from './core';

type Row = { service: string; display_name?: string; worked: boolean };

test('COMPOSE: a filled form shows its service, the other service\'s log and the core\'s preview', async ({ page }) => {
  await knowPeer();
  const held = await ids(API, 'out');
  const services = (await line(API, { cmd: 'services_list' })).services as Row[];
  const mine = services.find((s) => s.service === SERVICE)!;
  const subj = 'T1 PREVIEW';
  const remarks = 'PRACTICE PREVIEW TEXT';
  const core = await line(API, { cmd: 'compose_check', service: SERVICE, template: 'GENADMIN_SIMPLE', routing: PEER, to: PEER, subj, remarks });
  expect(core).toMatchObject({ ok: true, ready: true });
  expect(String(core.preview)).toContain(remarks);
  await compose(page);
  await page.getByTestId('f-to_station').fill(PEER);
  await page.getByTestId('f-subject').fill(subj);
  await page.getByTestId('f-text').fill(remarks);
  await page.keyboard.press('Tab'); // leaving a field asks the core's check
  await expect(page.getByTestId('preview')).toContainText(subj);
  await expect(page.getByTestId('preview')).toContainText(remarks);
  expect(services.filter((s) => s.worked && s.service !== SERVICE).length, 'the core works a second service').toBeGreaterThan(0);
  await expect(page.getByTestId('compose-dual')).toBeVisible();
  // The fold's line names how many rows it holds.
  const rows = page.getByTestId('shown').locator('tbody tr');
  const folded = await rows.count();
  const label = await page.getByTestId('shown-more-label').innerText();
  await expect(page.getByTestId('shown-more')).toContainText(label);
  await page.keyboard.press(act('compose', 'more'));
  await expect.poll(() => rows.count()).toBeGreaterThan(folded);
  // The service row stands under the fold.
  await expect(page.getByTestId('shown-service-value')).toHaveText(words('compose-service-book', { name: mine.display_name || SERVICE }));
  await expect(page.getByTestId('shown-service')).toContainText(words('compose-service-book', { name: mine.display_name || SERVICE }));
  expect(label).toBe(words('shown-more-label', { n: (await rows.count()) - folded }));
  expect(await ids(API, 'out')).toEqual(held);
});

test('two messages from one form: MSG-VIEW shows the classification the core stored for each', CONTROLLER, async ({ page }) => {
  await needsController();
  await releaseEmcon();
  await knowPeer();
  const held = await ids(API, 'out');
  const added = async () => (await ids(API, 'out')).filter((id) => !held.includes(id));
  const form = await line(API, { cmd: 'compose_form', template: 'GENADMIN_SIMPLE', service: SERVICE });
  const field = (form.fields as { key: string; default?: string; choices?: string[] }[]).find((f) => f.key === 'class')!;
  const other = field.choices!.find((c) => c !== field.default)!;
  const body = async (id: string) => String(((await line(API, { cmd: 'get', id })).messages as { body: string }[])[0]!.body);
  // Under EMCON the core queues what the page sends and nothing is keyed.
  await line(API, { cmd: 'emcon', on: 'Y' });
  try {
    await compose(page);
    const done: string[] = [];
    const write = async (n: number) => {
      await page.getByTestId('f-to_station').fill(PEER);
      await page.getByTestId('f-subject').fill(`T1 CLASS ${n}`);
      await page.getByTestId('f-text').fill('PRACTICE');
      await page.keyboard.press(act('compose', 'send'));
      await expect.poll(async () => (await added()).length, { timeout: AIR_MS }).toBe(n);
      const id = (await added()).find((x) => !done.includes(x))!;
      await expect(page.getByTestId('help-line')).toContainText(words('confirm.wait-emcon', { ids: id }), { timeout: AIR_MS });
      done.push(id);
      return id;
    };
    await page.getByTestId('f-more-class').selectOption(other);
    const first = await write(1);
    const second = await write(2); // the classification is not touched
    expect(await body(first)).toContain(other);
    // No document says which classification the second keeps. The page shows what the core stored.
    test.info().annotations.push({ type: 'class of the second', description: (await body(second)).includes(other) ? 'as the first' : 'not as the first' });
    for (const id of [first, second]) {
      await page.keyboard.press(fkey('outbox'));
      // Read, not a double click: view.spec.ts says why.
      await page.locator(`[data-testid^="outbox-row-"][data-id="${id}"]`).click();
      await page.keyboard.press(act('msg-outbox', 'read'));
      await expect(page.getByTestId('view-title')).toContainText(id);
      for (const text of (await body(id)).split(/\r*\n/).map((l) => l.trim()).filter(Boolean)) {
        await expect(page.getByTestId('view-pane')).toContainText(text);
      }
    }
  } finally {
    for (const id of await added()) await line(API, { cmd: 'cancel', id });
    await releaseEmcon();
  }
});
