// W1 walk against the stub core: MSG-OUTBOX and MSG-PENDING, by keyboard and by mouse. Every
// change is a question answered by a trusted keyboard y; release and requeue are traffic.
import { expect, test, type Locator, type Page } from '@playwright/test';
import { QUESTION_SETTLE_MS } from '../src/keys';
import { expectFrame, openStub, stubCalls, yes } from './helpers';
import { expectEntry, expectHolds, key, literal, pattern, pinProfile, PROFILE, upTo, words } from './sheet';

/** An outbound message's state as the lists show it: the state's word and its code. */
const outState = (code: string) => words('out-state', { word: words(`out-state-${code}`), state: code.toUpperCase() });
/** Queued, or already written for gale-key: either is "waiting" here. */
const waitingOrWritten = () => new RegExp(`${literal(outState('written'))}|${literal(outState('queued'))}`);
const marked3 = { id: 'ask-mark-all.lines', slots: { n: 3, list: words('ask-mark-all.list-pending'), state: words('ask-mark-all.state-processed') } };
/** One of MSG-PENDING's counts: the entry that names it, and the number beside it. */
async function count(page: Page, which: 'needs-action' | 'format-errors', n: number) {
  const c = page.getByTestId(`pending-counts-${which}`);
  await expect(c).toHaveAttribute('data-text-id', `pending-counts-${which}`);
  await expect(c.locator('b')).toHaveText(String(n));
}

test('MSG-OUTBOX by keyboard and mouse: hold, release, cancel, requeue', async ({ page }) => {
  await openStub(page);
  await page.evaluate(() => {
    const s = (window as unknown as { __galeStub: { core: { handle: (r: Record<string, string>) => unknown; writes: boolean } } }).__galeStub;
    // It stays queued, so h may hold it: the core holds only queued traffic (#28 item 4).
    s.core.writes = false;
    s.core.handle({ cmd: 'compose_send', template: 'GENADMIN_SIMPLE', service: 'mars', routing: 'AAM492', to: 'AAM492', subj: 'S', remarks: 'T' });
  });
  await page.keyboard.press('o');
  await expect(page.getByTestId('outbox-row-0')).toContainText(outState('queued'));
  await expect(page.getByTestId('outbox-row-0')).toContainText('#1');
  await page.keyboard.press('h');
  await expectEntry(page.getByTestId('help-line'), 'msg.pick-first'); // B1
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('h');
  await expect(page.getByTestId('confirm')).toHaveCount(0); // acts at once (calls.ts DIRECT)
  await expect(page.getByTestId('outbox-row-0')).toContainText(outState('held'));
  // From here the core writes what it queues, as a station's does.
  await page.evaluate(() => {
    (window as unknown as { __galeStub: { core: { writes: boolean } } }).__galeStub.core.writes = true;
  });
  await page.keyboard.press('r');
  await yes(page, { id: 'gate.wav-queued' });
  // The y's act runs on to gale-key's confirm (no sooner than 0.6 s after its prepare): one question at a time.
  await expect(page.getByTestId('help-line')).toHaveText(pattern('confirm.asked-of-gale-key'));
  await expect(page.getByTestId('outbox-row-0')).toContainText(waitingOrWritten());
  await page.getByTestId('outbox-row-0').click();
  await page.getByTestId('action-x').click();
  await yes(page, { id: 'ask-cancel.title', slots: { id: 'AAM491-17' } });
  await expect(page.getByTestId('outbox-row-0')).toContainText(outState('cancelled'));
  await page.getByTestId('action-a').click();
  await yes(page, { id: 'ask-requeue.title', slots: { id: 'AAM491-17' } });
  await expect(page.getByTestId('outbox-row-0')).toContainText(waitingOrWritten());
  for (const c of ['hold', 'release', 'cancel', 'requeue']) expect(await stubCalls(page, c), c).toBe(1);
  await page.getByTestId('st-queued').click(); // the counter opens this screen: already here
  await page.getByTestId('outbox-row-0').dblclick();
  await expect(page.getByTestId('screen-id')).toHaveText('MSG-VIEW');
  await expect(page.getByTestId('action-k')).toHaveCount(0);
});

test('MSG-OUTBOX: release and requeue are refused off the pinned route and in training, before any question', async ({ page }) => {
  await openStub(page);
  await page.evaluate(() => {
    const s = (window as unknown as { __galeStub: { core: { handle: (r: Record<string, string>) => unknown; modem: string; writes: boolean } } }).__galeStub;
    s.core.writes = false;
    s.core.handle({ cmd: 'compose_send', template: 'GENADMIN_SIMPLE', service: 'mars', routing: 'AAM492', to: 'AAM492', subj: 'S', remarks: 'T' });
    s.core.modem = 'STANAG 5066 node';
  });
  await page.keyboard.press('o');
  await expect(page.getByTestId('outbox-row-0')).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('h');
  await expect(page.getByTestId('help-line')).toHaveText(pattern('do-hold.refused')); // N2
  // l and R are offered on a held message only (#28 item 4: the core releases a held one and
  // requeues no queued one).
  await expect(page.getByTestId('action-r')).toHaveCount(0);
  await expect(page.getByTestId('action-a')).toHaveCount(0);
  await page.evaluate(() => {
    const s = (window as unknown as { __galeStub: { core: { outbox: { core_state: string }[] } } }).__galeStub;
    s.core.outbox[0].core_state = 'held';
  });
  await expect(page.getByTestId('outbox-row-0')).toContainText(outState('held'));
  await expect(page.getByTestId('action-h')).toHaveCount(0);
  await page.keyboard.press('r');
  await expect(page.getByTestId('help-line')).toContainText(upTo(words('gate.route-not-wav', { route: '' }), ' ('));
  await page.evaluate(() => {
    const s = (window as unknown as { __galeStub: { core: { modem: string; training: boolean } } }).__galeStub;
    s.core.modem = 'loopback';
    s.core.training = true;
  });
  // Practice shows every open screen anew (state/frame.ts flipTraining). Until the list is read again no message is picked.
  await expect(page.getByTestId('training')).toBeVisible();
  await expect(page.getByTestId('outbox-row-0')).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('a');
  await expectHolds(page.getByTestId('help-line'), 'ask-requeue.refused');
  await expect(page.getByTestId('help-line')).toContainText(upTo(words('gate.training-refused'), ':'));
  await expect(page.getByTestId('confirm')).toHaveCount(0);
  expect(await stubCalls(page, 'release')).toBe(0);
  expect(await stubCalls(page, 'hold')).toBe(0);
  expect(await stubCalls(page, 'requeue')).toBe(0);
});

test('MSG-PENDING in the Station layer: mark all and discard all by keyboard; one by mouse', async ({ page }) => {
  await openStub(page);
  await page.keyboard.press('p');
  await expectEntry(page.getByTestId('help-line'), 'note.station-only', { what: words('screen-MSG-PENDING') });
  await page.keyboard.press('F8');
  await page.keyboard.press('p');
  await count(page, 'needs-action', 3);
  await expectFrame(page);
  await page.getByTestId('list-head-1').click();
  await page.getByTestId('errors-row-0').click();
  await page.getByTestId('action-d').click();
  await expect(page.getByTestId('confirm')).toHaveCount(0); // acts at once (calls.ts DIRECT)
  await count(page, 'format-errors', 0);
  await page.keyboard.press('Tab');
  await page.keyboard.press('X');
  await yes(page, marked3);
  await expectHolds(page.getByTestId('help-line'), 'ask-mark-all.done', { done: 3, state: words('ask-mark-all.state-processed') });
  await count(page, 'needs-action', 0);
  await page.keyboard.press('F8');
  await expect(page.getByTestId('screen-id')).toHaveText('MAIN');
  expect(await stubCalls(page, 'mark_all')).toBe(0); // the core's mark_all takes no ids (B1)
  expect(await stubCalls(page, 'mark')).toBe(4); // d, then exactly the 3 named
});

// B1 (W1 review), end to end with a trusted y: a Flash that arrives while a message is selected,
// or between the mark-all question and its y, is never acted on.
test('B1: arrivals never move the selection, and mark all marks only the ids it named', async ({ page }) => {
  const arrive = (n: number) => page.evaluate((k) => {
    const c = (window as unknown as { __galeStub: { core: { inbox: Record<string, unknown>[] } } }).__galeStub.core;
    c.inbox.unshift({ ...c.inbox[0], id: `AAM492-${k}`, from: 'AAM492', prec: 'Z', record: 10 + k, state: 'NEW', read: false, processed: false, discarded: false, qsl: [], events: [] });
  }, n);
  const processed = (id: string) => page.evaluate((i) =>
    (window as unknown as { __galeStub: { core: { inbox: { id: string; processed: boolean }[] } } }).__galeStub.core.inbox.find((m) => m.id === i)?.processed, id);
  await openStub(page);
  await page.keyboard.press('m');
  await expect(page.getByTestId('inbox-row-0')).toBeVisible();
  await page.keyboard.press('ArrowDown');
  await arrive(8);
  await expect(page.getByTestId('inbox-row-0')).toHaveAttribute('data-id', 'AAM492-8', { timeout: 5000 });
  await expect(page.locator('[data-testid^="inbox-row-"][aria-selected="true"]')).toHaveAttribute('data-id', 'AAM493-7');
  await page.keyboard.press('x');
  await expectEntry(page.getByTestId('help-line'), 'do-mark.done', { id: 'AAM493-7', state: words('do-mark.state-processed') });
  expect(await processed('AAM492-8')).toBe(false);

  await page.keyboard.press('q');
  await page.keyboard.press('F8');
  await page.keyboard.press('p');
  await expect(page.getByTestId('pending-row-0')).toBeVisible();
  await page.keyboard.press('X');
  await expect(page.locator('[data-testid="confirm-line"][data-text-id="ask-mark-all.ids"]')).toHaveText(words('ask-mark-all.ids', { ids: 'AAM492-8, AAM494-2, AAM495-11' }));
  await arrive(9);
  await yes(page, marked3);
  await expectHolds(page.getByTestId('help-line'), 'ask-mark-all.done', { done: 3, state: words('ask-mark-all.state-processed') });
  expect(await processed('AAM492-9')).toBe(false);
  await count(page, 'needs-action', 1);
});

/** The parts of an element's text that the window, or a box around them that clips, does not show. */
function cut(at: Locator): Promise<string[]> {
  return at.evaluate((el) => {
    const range = document.createRange();
    range.selectNodeContents(el);
    const out: string[] = [];
    for (const r of Array.from(range.getClientRects())) {
      if (r.left < 0 || r.top < 0 || r.right > window.innerWidth + 0.5 || r.bottom > window.innerHeight + 0.5) out.push('window');
      for (let box: Element | null = el; box; box = box.parentElement) {
        const s = getComputedStyle(box);
        if (s.overflowX === 'visible' && s.overflowY === 'visible') continue;
        const b = box.getBoundingClientRect();
        if (r.left < b.left - 0.5 || r.right > b.right + 0.5 || r.top < b.top - 0.5 || r.bottom > b.bottom + 0.5) out.push(box.getAttribute('data-testid') ?? box.tagName);
      }
    }
    return out;
  });
}

// The words of a failed message say what to do before it is sent again: at 1280x720 no part of them may be cut.
for (const language of ['en', 'ste']) {
  test(`the line of a failed message is read whole at 1280x720, ${language}`, async ({ page }) => {
    pinProfile(PROFILE, language);
    try {
      await openStub(page);
      const id = await page.evaluate(() => {
        type Stub = { core: { writes: boolean; handle: (r: Record<string, string>) => unknown; outbox: { id: string; core_state: string }[] } };
        const { core } = (window as unknown as { __galeStub: Stub }).__galeStub;
        core.writes = false;
        core.handle({ cmd: 'compose_send', template: 'GENADMIN_SIMPLE', service: 'mars', routing: 'AAM492', to: 'AAM492', subj: 'S', remarks: 'T' });
        const m = core.outbox.find((x) => x.core_state === 'queued')!;
        m.core_state = 'failed';
        return m.id;
      });
      const help = words('out-state-help-failed');
      await page.keyboard.press('o');
      await expect(page.getByTestId('outbox-row-0')).toContainText(outState('failed'));
      await page.keyboard.press('ArrowDown');
      const line = page.getByTestId('outbox-state-help');
      await expect(line).toHaveText(words('outbox-state-help', { id, help }));
      expect(await cut(line)).toEqual([]);
      await page.keyboard.press('Enter');
      const state = page.getByTestId('view-state');
      await expect(state).toContainText(help);
      expect(await cut(state)).toEqual([]);
    } finally {
      pinProfile(null);
    }
  });
}

// mARScom-web#59: a refusal after "Send it?" ends with the place that corrects it, so no part of it may be cut.
const REFUSALS = {
  'PTT line step': 'not keyed: the PTT method in use (rts) has not been confirmed on the dummy-load bench (the bench step, then the PTT line step: in mARScom Station Setup, "Test the transmitter into the dummy load")',
  'first on air': 'not keyed: on-air keying is not enabled: the first on-air key is not recorded on this station (the first on-air step, on the STEPS screen). On the station screen open SETTINGS, then STEPS, and do FIRST ON AIR',
};

for (const size of [{ width: 1280, height: 720 }, { width: 1024, height: 768 }]) {
  for (const language of ['en', 'ste']) {
    for (const [name, error] of Object.entries(REFUSALS)) {
      test(`a refused send is read to its last word at ${size.width} px, ${language}, ${name}`, async ({ page }) => {
        await page.setViewportSize(size);
        await openStub(page, `&lang=${language}`, 'as-started');
        await page.keyboard.press(key('fkeys', 'emcon').key);
        await expect(page.getByTestId('confirm')).toBeFocused();
        await page.waitForTimeout(400);
        await page.keyboard.press('y');
        await expect(page.getByTestId('st-emcon')).toHaveAttribute('data-text-id', 'strip.emcon-off');
        await page.waitForTimeout(QUESTION_SETTLE_MS);
        await page.evaluate((refusal) => {
          type Stub = { core: { writes: boolean; handle: (r: Record<string, string>) => unknown }; request: (req: { cmd: string }, timeout?: number) => Promise<unknown> };
          const stub = (window as unknown as { __galeStub: Stub }).__galeStub;
          const request = stub.request.bind(stub);
          stub.request = async (req, timeout) => (req.cmd === 'key_prepare' ? { ok: false, error: refusal } : request(req, timeout));
          // It stays queued, so h may hold it, and r then asks to release it.
          stub.core.writes = false;
          stub.core.handle({ cmd: 'compose_send', template: 'GENADMIN_SIMPLE', service: 'mars', routing: 'AAM492', to: 'AAM492', subj: 'S', remarks: 'T' });
        }, error);
        await page.keyboard.press('o');
        await expect(page.getByTestId('outbox-row-0')).toContainText('(QUEUED)');
        await page.keyboard.press('ArrowDown');
        await page.keyboard.press('h');
        await expect(page.getByTestId('outbox-row-0')).toContainText('(HELD)');
        await page.evaluate(() => { (window as unknown as { __galeStub: { core: { writes: boolean } } }).__galeStub.core.writes = true; });
        // The release writes the message and asks gale-key to get it ready: the refusal comes instead of the y.
        await page.keyboard.press('r');
        const line = page.getByTestId('help-line');
        // The core's words after `not keyed: `, whole: the reason, then the place that corrects it.
        await expect(line).toContainText(error.slice('not keyed: '.length));
        const seen = await line.evaluate((el) => {
          const node = el.firstChild as Text;
          const range = document.createRange();
          range.setStart(node, node.data.trimEnd().lastIndexOf(' ') + 1);
          range.setEnd(node, node.data.length);
          const word = range.getBoundingClientRect();
          const box = el.getBoundingClientRect();
          const inside = (r: DOMRect) => r.left >= 0 && r.top >= 0 && r.right <= window.innerWidth && r.bottom <= window.innerHeight;
          // The bars are as wide as the frame (1280 px at least): the wrapped line must not push one off the bottom.
          const onScreen = (id: string) => {
            const r = document.querySelector(`[data-testid="${id}"]`)!.getBoundingClientRect();
            return r.top >= 0 && r.bottom <= window.innerHeight;
          };
          return {
            lastWord: inside(word) && word.right <= box.right && word.bottom <= box.bottom,
            notCut: inside(box) && el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight,
            keys: onScreen('action-bar') && onScreen('fkey-bar') && onScreen('status-strip'),
          };
        });
        expect(seen).toEqual({ lastWord: true, notCut: true, keys: true });
        if (process.env.GALE_SHOTS) await page.screenshot({ path: `${process.env.GALE_SHOTS}/${size.width}-${language}-${name.replaceAll(' ', '-')}.png` });
      });
    }
  }
}
