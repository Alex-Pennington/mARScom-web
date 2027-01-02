// The round trip's own rules, without a station or a browser (they run in every T1): ROADMAP 4.1 rule
// 5 (every cap 60 s; a wait fails at once on refused, failed, cancelled or held). The screens here are fakes that answer the frame's testids; no
// core answers and no call, address or frequency is real.
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { expect, test, type Page } from '@playwright/test';
import { CAP_MS, capWait, COMPOSE_READY_EXPR, composeSend, failFast, FINAL_STATES, isViewOf, QUESTION_LINES_EXPR, QUESTION_WAIT_MS, slotsOf, STILL_LOADING, WRITE_NOT_CONFIRMED, type AskedLine } from './roundtrip';
import { sendQuestion } from '../src/screens/msg/text';
import { words } from './sheet';
import { summaryLines, WRITTEN_WAIT_MS, writePending } from '../src/confirm/controller';
import { textIdOf } from '../src/sheet';
import { PlaywrightUI, sel, SEEN_EXPR, type Reply, type Station, type StationUI } from './station';
import { clipRows, receivedClip, RECEIVED_MATCH, voiceFailure, waitForSpeech } from './voice';

const dir = () => mkdtempSync(join(process.env.TMPDIR || tmpdir(), 'rt-logic-'));

test('Playwright failure capture writes the screen text and DOM', async () => {
  const page = {
    async evaluate(expr: string) {
      return expr === SEEN_EXPR
        ? { screen: 'MSG-OUTBOX', text: 'Visible outbox text' }
        : '<html><body>Visible outbox text</body></html>';
    },
  } as unknown as Page;
  const output = dir();
  const files = await new PlaywrightUI(page).capture(output, 'B-playwright');
  expect(files).toEqual([join(output, 'B-playwright.txt'), join(output, 'B-playwright.html')]);
  const [txt, html] = files;
  expect(readFileSync(txt, 'utf8')).toContain('\n\nVisible outbox text\n');
  expect(readFileSync(html, 'utf8')).toContain('<body>Visible outbox text</body>');
});

/** A screen that shows its station up, on whatever screen is asked for, and captures nothing. */
/** A core whose out rows are the table given; compose_send answers with id. */
test('voice receive reports an arrived clip and a definitive decoder refusal immediately', async () => {
  const commands: string[] = [];
  const far: Pick<Station, 'name' | 'api'> = {
    name: 'far bench',
    api: { async call(cmd) {
      commands.push(cmd);
      return cmd === 'get' ? { ok: true } : { ok: false, error: 'c2dec not found' };
    } },
  };
  await expect(waitForSpeech(far, 'fixture', Date.now())).rejects.toThrow('clip arrived, speech decode failed: c2dec not found');
  expect(commands).toEqual(['get', 'voice_audio']);
});

test('voice failure line (#118) says whether the clip arrived and whether it decoded', () => {
  expect(voiceFailure('far bench', false, 'waiting for the expected clip')).toBe('far bench: clip did not arrive at the far core, speech not decoded');
  expect(voiceFailure('far bench', true, 'no live speech for this message')).toBe('far bench: clip arrived, speech not decoded (no live speech for this message)');
});

// #164: on the air the far clip is found by the send it belongs to, not by its bytes. A clip with a two-byte error has
// another DEC- id than the clip sent; message matching still finds it, and says which failure when it cannot.
function farCore(rows: { id: string; service: string; profile: string; report?: string }[]): Pick<Station, 'name' | 'api'> {
  return {
    name: 'far bench',
    api: { async call(cmd: string, f?: Record<string, unknown>): Promise<Reply> {
      if (cmd === 'list') return { ok: true, messages: rows.map((r) => ({ id: r.id, direction: 'in' })) };
      const r = rows.find((x) => x.id === f?.id);
      if (cmd === 'get' && r)
        return { ok: true, reception: { report: r.report ?? 'controller', service: r.service, voice: { profile: r.profile } } };
      return { ok: false, error: 'no message with that id' };
    } } as Station['api'],
  };
}

test('voice on the air (#164): the clip of the send is found with a two-byte error, by the send, not by its hash', async () => {
  const sent = 'DEC-0123456789ab';            // the clip sent
  const got = 'DEC-ba9876543210';             // the same clip with two bytes changed on the air
  const before = new Set(['DEC-000000000001']);
  const far = farCore([{ id: 'DEC-000000000001', service: 'svc', profile: 'melpe-2400' },
    { id: got, service: 'svc', profile: 'melpe-2400' }, { id: 'DEC-000000000002', service: 'svc', profile: 'melpe-600' }]);
  expect(await receivedClip(far, 'svc', 'melpe-2400', before, 500)).toBe(got);
  // exact matching, the old leg, never finds the clip sent: the far core does not hold it
  expect((await far.api.call('get', { id: sent })).ok).toBe(false);
  // not yet reported by the controller: not this send's clip yet
  expect(clipRows([{ id: got, reception: { report: 'none', service: 'svc', voice: { profile: 'melpe-2400' } } }], before, 'svc', 'melpe-2400')).toEqual([]);
});

test('voice on the air (#164): zero rows and ambiguous fail, each by name, with the fields matched on', async () => {
  const none = farCore([{ id: 'DEC-000000000003', service: 'other', profile: 'melpe-2400' }]);
  await expect(receivedClip(none, 'svc', 'melpe-2400', new Set(), 300)).rejects.toThrow(`zero rows match this send's clip`);
  await expect(receivedClip(none, 'svc', 'melpe-2400', new Set(), 300)).rejects.toThrow(`matched on ${RECEIVED_MATCH}`);
  const two = farCore([{ id: 'DEC-000000000004', service: 'svc', profile: 'melpe-2400' }, { id: 'DEC-000000000005', service: 'svc', profile: 'melpe-2400' }]);
  await expect(receivedClip(two, 'svc', 'melpe-2400', new Set(), 300)).rejects.toThrow('ambiguous: 2 rows match');
  await expect(receivedClip(two, 'svc', 'melpe-2400', new Set(), 300)).rejects.toThrow(`matched on ${RECEIVED_MATCH}`);
});

test('rule 5: every cap is 60 s, and a longer wait is held to it', () => {
  expect(CAP_MS).toBe(60_000);
  expect(capWait(300_000)).toBe(60_000);
  expect(capWait(20_000)).toBe(20_000);
  expect(capWait(Number('not a number'))).toBe(60_000);
  expect(capWait(0)).toBe(60_000);
});

test('rule 5: a row in a final state fails at once, by state or by core_state', () => {
  expect([...FINAL_STATES]).toEqual(['refused', 'failed', 'cancelled', 'held', 'expired']);
  for (const st of FINAL_STATES) {
    expect(() => failFast('A', { id: 'X-1', state: st, last_error: 'the gate is closed' })).toThrow(`X-1 is ${st} (the gate is closed)`);
    expect(() => failFast('A', { id: 'X-1', core_state: st.toUpperCase() })).toThrow(`X-1 is ${st}`);
  }
  for (const st of ['queued', 'sending', 'sent', '']) expect(() => failFast('A', { id: 'X-1', state: st })).not.toThrow();
  expect(() => failFast('A', undefined)).not.toThrow();
});

// ---- the whole round trip on a fake pair: the core's rows as api_inbox.cpp write_item gives them
// (list with dir: core_state, receipt_id, receipted, receipt; no last_error, which only get's
// messages[0] carries), and a screen that draws each row from its own core, as MsgList does. ----

/** The question's lines as ConfirmPanel draws them for a prepare's confirm summary (summaryLines, each tagged by the
 * sheet entry it shows, as ConfirmPanel's data-text-id). */
const drawn = (confirm: Record<string, unknown>): AskedLine[] =>
  summaryLines({ ok: true, confirm, expires_s: 30 }).map((text) => ({ tag: textIdOf(text) ?? '', text }));

/** The stand-in cores' channels and services (labels only, never a frequency): ars sends with its station ID. */
/** The y question of a stand-in kiosk's send of message id: ars, on TEST1A, its station ID going out. */
/** A stand-in station that says the id its next send will get, so its kiosk can draw the question first. */
/** A screen on core c: the frame's testids, MsgList rows by data-id, MSG-VIEW of the row last read. */
/** Two fake cores wired to each other: compose_send lands in the peer's in rows, qsl send=Y receipts it. */
test('rule 5: expired is a final state', () => {
  expect(() => failFast('A', { id: 'X-1', core_state: 'expired' })).toThrow('X-1 is expired');
});

test('COMPOSE readiness follows the send guard even with the previous caption and both lists', () => {
  const read = new Function('document', `return ${COMPOSE_READY_EXPR}`);
  for (const state of ['loading', 'blind', 'ready']) {
    const shown = {
      querySelector: () => ({ textContent: `${words('shown-caption')}: Previous form` }),
      getAttribute: (name: string) => name === 'data-lists' ? 'read' : name === 'data-compose-ready' ? state : null,
    };
    expect(read({ querySelector: (selector: string) => selector === sel('shown') ? shown : null })).toBe(state);
  }
});

/**
 * COMPOSE as the app draws it while its form loads: COMPOSE_READY_EXPR reads 'loading' for the first
 * `loadingReads` reads, then 'ready'. A Ctrl+Enter before then gets the app's own "still loading" help line
 * (Compose.tsx:429) and no question; one after it gets the question, and y closes it.
 */
function composeUI(loadingReads: number, earlyEnterAt = -1) {
  let reads = 0;
  let question: string | null = null;
  let help = '';
  const keys: string[] = [];
  const ui: StationUI = {
    kind: 'playwright',
    async evaluate<T>(expr: string): Promise<T> {
      if (expr === COMPOSE_READY_EXPR) {
        reads += 1;
        return (reads > loadingReads ? 'ready' : 'loading') as T;
      }
      const id = /data-testid=\\?"([^"\\]+)\\?"/.exec(expr)?.[1];
      return (id === 'confirm' ? question : id === 'help-line' ? help : null) as T;
    },
    async key(k: string) {
      keys.push(`${k}@${reads}`);
      if (k === 'y') question = null;
      else if (reads > loadingReads && keys.length - 1 !== earlyEnterAt) question = sendQuestion();
      else help = words('compose-say-form-loading');
    },
    async type() {},
    async capture() { return []; },
  };
  return { ui, keys };
}

test('A sends: Ctrl+Enter waits until COMPOSE says its form and lists are in (T3 run 20261130T174635Z)', async () => {
  const { ui, keys } = composeUI(5);
  const note = await composeSend(ui, 'QQ9AAA', CAP_MS);
  // One Ctrl+Enter, pressed only after the sixth read, the first that said ready; then y.
  expect(keys).toEqual(['Ctrl+Enter@6', 'y@6']);
  expect(note).toBe('');
});

test('A sends: a Ctrl+Enter COMPOSE still answers "still loading" sent nothing, so it goes once more when ready', async () => {
  expect(STILL_LOADING.test(words('compose-say-form-loading'))).toBe(true);
  expect(STILL_LOADING.test(words('compose-say-lists-loading'))).toBe(true);
  const { ui, keys } = composeUI(0, 0);   // ready at once, but the first Ctrl+Enter finds the form loading
  const note = await composeSend(ui, 'QQ9AAA', CAP_MS);
  expect(keys.filter((k) => k.startsWith('Ctrl+Enter'))).toHaveLength(2);
  expect(keys[keys.length - 1].startsWith('y@')).toBe(true);
  expect(note).toContain('still loading (nothing sent)');
});

test('A sends: COMPOSE that never loads fails at the cap, with no Ctrl+Enter pressed', async () => {
  const { ui, keys } = composeUI(Number.MAX_SAFE_INTEGER);
  await expect(composeSend(ui, 'QQ9AAA', 300)).rejects.toThrow('QQ9AAA: COMPOSE has its form and both lists: not within 300 ms');
  expect(keys).toEqual([]);
});

/**
 * COMPOSE after its Ctrl+Enter, as the Confirmer runs a burst send: the message is queued and the form empties at
 * once, the help line says the core has not written it yet, and the question shows after questionAfterMs, or the
 * help line ends on refusal instead.
 */
function queuedUI(questionAfterMs: number, refusal?: string) {
  let enteredAt = 0;
  let answered = false;
  const keys: string[] = [];
  const ui: StationUI = {
    kind: 'playwright',
    async evaluate<T>(expr: string): Promise<T> {
      if (expr === COMPOSE_READY_EXPR) return 'ready' as T;
      const id = /data-testid=\\?"([^"\\]+)\\?"/.exec(expr)?.[1];
      const since = enteredAt ? Date.now() - enteredAt : -1;
      const asking = since >= questionAfterMs && !answered && !refusal;
      if (id === 'confirm') return (asking ? sendQuestion() : null) as T;
      if (id === 'help-line') {
        if (since < 0) return 'Text: What you want to say.' as T;
        if (refusal && since >= questionAfterMs) return refusal as T;
        return `${words('compose-note-queued', { id: 'QQ9AAA-11', to: 'QQ9BBB' })}; ${writePending(['QQ9AAA-11'])}` as T;
      }
      return null as T;
    },
    async key(k: string) {
      keys.push(k);
      if (k === 'Ctrl+Enter') enteredAt = Date.now();
      if (k === 'y') answered = true;
    },
    async type() {},
    async capture() { return []; },
  };
  return { ui, keys };
}

test('A sends: the question that comes after the core is slow to write is still taken (choice 6, 2026-12-04)', async () => {
  // Har's core wrote a stage-5 send 16 s after queueing it; the Confirmer waits WRITTEN_WAIT_MS for it, saying so.
  expect(QUESTION_WAIT_MS).toBeGreaterThan(WRITTEN_WAIT_MS);
  test.setTimeout(QUESTION_WAIT_MS + 10_000);
  const { ui, keys } = queuedUI(10_500);
  await composeSend(ui, 'QQ9AAA', CAP_MS);
  expect(keys).toEqual(['Ctrl+Enter', 'y']);
});

test("A sends: the screen's word that the core never wrote the message fails at once, with that word", async () => {
  const refusal = `${words('compose-note-queued', { id: 'QQ9AAA-11', to: 'QQ9BBB' })}; ${words('confirm.wait-not-confirmed', { id: 'QQ9AAA-11' })}`;
  expect(WRITE_NOT_CONFIRMED.test(refusal)).toBe(true);
  const { ui, keys } = queuedUI(300, refusal);
  const t0 = Date.now();
  await expect(composeSend(ui, 'QQ9AAA', CAP_MS)).rejects.toThrow(`QQ9AAA: COMPOSE queued the message and no question came: ${refusal}`);
  expect(Date.now() - t0).toBeLessThan(5_000);
  expect(keys).toEqual(['Ctrl+Enter']);
});

// ---- the ALE leg's 6b (roundtrip.ts keepLink): strictly alternating, as an ARQ exchange: A sends message k+1 only
// once B's receipt for message k is in at A, or the exchange is known lost, or its bound has passed; and each core's
// report of each frame is kept, row by row, for the leg's gaps (MIL-STD-188-141B A.5.5.3.5.2) ----

/** Short exchange bounds for the fakes (roundtrip.ts KeepWaits). */
// ---- keepLink through the screens, twice and more in a row (choice 6, 2026-12-01: the second message waited 60 s for
// COMPOSE's To field). The screens here behave as gale-web's do where a repeat depends on it: COMPOSE puts the cursor
// in To only when it opens (Compose.tsx, its mount effect) and keeps its screen after a send, its fields empty and
// the cursor where it was; opening the screen already showing does nothing (state/frame.ts 'open'); a screen change
// clears the help line's note; MSG-VIEW opens on the selected row and its title names that row's id; a question
// takes only y. The cores are fakePair's, behind the line API the screens call. ----

/** A kiosk over station s's core (s.api): COMPOSE, MSG-OUTBOX, MSG-INBOX and MSG-VIEW, driven by keys only. */
// ---- 6c, a message by ARQ on the link (roundtrip.ts arqTrip): kiosks whose MSG-VIEW reads the message once, on opening,
// as View.tsx does, with its EVENTS from the core; the core notes "goes with ARQ" at the send and the confirm later. ----

test('isViewOf takes the loaded titles and not the placeholder drawn before the message loads', () => {
  const id = '4711';
  expect(isViewOf(words('view-title.from', { party: 'PEER', id }), id)).toBe(true);
  expect(isViewOf(words('view-title.to', { party: 'PEER', id }), id)).toBe(true);
  expect(isViewOf(words('view-title.open', { id }), id)).toBe(false);
  expect(isViewOf(words('view-title.from', { party: 'PEER', id: '4712' }), id)).toBe(false);
  expect(isViewOf(null, id)).toBe(false);
});

// ---- the y question names the service, the channel and the station ID (ROADMAP stage 1), each read by tag and slot
// value against the core's API. The lines are gale-web's own (summaryLines, tagged as ConfirmPanel tags them); the
// core is a table. Channel labels only, never a frequency. ----

/** A core with one message of `service`, the channels and services_list rows given. */
test('the y question: its key line reads back as its slots, by the sheet entry', () => {
  const [keys] = drawn({ msg_id: 'QQ9AAA-1', service: 'ars', channel: 'TEST1A', id: true });
  expect(keys.tag).toBe('confirm.keys-line');
  expect(slotsOf('confirm.keys-line', keys.text)).toEqual({ msg: 'QQ9AAA-1', service: 'ARS', channel: 'TEST1A' });
  expect(slotsOf('confirm.keys-line', 'some other words')).toBeNull();
  expect(QUESTION_LINES_EXPR).toContain('data-testid=\\"confirm-line\\"');
});

// ---- a send that would cross services is refused on the kiosk, before any question and before anything is queued:
// COMPOSE's check is gale-web's own (compose/service.ts addressService), over a book of test service addresses, made up.
