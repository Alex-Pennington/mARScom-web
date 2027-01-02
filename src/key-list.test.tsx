// The page's key list (#60): for each rule that decides a keypress, data-key-ready is compared with what the
// key then does. The real App runs with one probe screen in place of the operator's screens, so each action,
// field and question here is chosen by the test. Every key of the list is pressed on a fresh page.
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import type { ConfirmSpec } from './confirm/controller';
import { ARM_MS } from './confirm/protected';
import { StubCore, StubTransport } from './core/stub';
import { clearMarks, setMarks } from './frame/help-marks';
import { pressOf, QUESTION_SETTLE_MS } from './keys';
import { SCALE_MAX, type FrameState } from './state/frame';
import { useActions, useFrame, type Action } from './state/context';

const probe = vi.hoisted(() => ({
  actions: [] as unknown[],
  ran: [] as string[],
  field: false,
  drop: undefined as undefined | ((how: 'remove' | 'disable') => void),
  ask: undefined as undefined | ((s: unknown) => void),
  clearNote: undefined as undefined | (() => void),
}));

vi.mock('./screens/index', () => ({ Screen: () => <Probe /> }));
// jsdom's keys are never trusted, so no key could answer yes here. The rules stay judgeKey's and judgeTyping's own;
// only the browser's isTrusted flag is given. The browser's real keys are pressed in e2e/key-list.spec.ts.
vi.mock('./confirm/protected', async (orig) => {
  const real = await orig<typeof import('./confirm/protected')>();
  const trusted = (e: import('./confirm/protected').KeyLike) => ({
    key: e.key, isTrusted: true, repeat: e.repeat, isComposing: e.isComposing, ctrlKey: e.ctrlKey, altKey: e.altKey, metaKey: e.metaKey, timeStamp: performance.now(),
  });
  return {
    ...real,
    judgeKey: (e: import('./confirm/protected').KeyLike, at: number) => real.judgeKey(trusted(e), at),
    judgeTyping: (e: import('./confirm/protected').KeyLike, b: string, x: string) => real.judgeTyping(trusted(e), b, x),
  };
});

function Probe() {
  const { ask, dispatch } = useFrame();
  const [field, setField] = useState<'on' | 'removed' | 'disabled'>('on');
  probe.ask = ask as (s: unknown) => void;
  probe.clearNote = () => dispatch({ type: 'clearNote' });
  probe.drop = (how) => setField(how === 'remove' ? 'removed' : 'disabled');
  useActions(probe.actions as Action[]);
  return probe.field ? <FieldBox state={field} /> : null;
}
const FieldBox = ({ state }: { state: string }) => (state === 'removed' ? null : <input id="probe-field" disabled={state === 'disabled'} />);

/** A name of its own for each key the probe binds. */
const NAME: Record<string, Action['keyId']> = {
  k: 'msg-inbox.gotItQsl', K: 'msg-inbox.gotItReceipt', u: 'msg-list.undo', 'Ctrl+Enter': 'msg-search.search', Escape: 'msg-inbox.back', q: 'bar-end.main', F5: 'msg-inbox.new',
};
const own = (key: string, more: Partial<Action> = {}): Action => ({
  keyId: NAME[key], key, label: key, help: key, run: () => { probe.ran.push(key); }, ...more,
});
const question: ConfirmSpec = { title: 'T', lines: ['L'], question: 'Q', notTraffic: 'a test', act: async () => { probe.ran.push('act'); return { text: 'done' }; } } as ConfirmSpec;

/** `emcons`: the EMCON calls the page sent. With the link down the client still sends ON, on its second socket, which the stub lacks. */
interface Page { core: StubCore; t: StubTransport; emcons: unknown[] }
interface Case { name: string; initial?: Partial<FrameState>; actions?: Action[]; field?: boolean; setup?: boolean; prep?: (p: Page) => Promise<void> }

const tick = (ms = 0) => act(async () => { await new Promise((r) => setTimeout(r, ms)); });

async function open(c: Case): Promise<Page> {
  cleanup();
  clearMarks();
  probe.actions = c.actions ?? [];
  probe.ran = [];
  probe.field = c.field ?? false;
  const core = new StubCore();
  if (c.setup) core.setupNeeded = true;
  const t = new StubTransport(core, 0);
  const emcons: unknown[] = [];
  const request = t.request.bind(t);
  t.request = (req, ms) => { if (req.cmd === 'emcon') emcons.push(req); return request(req, ms); };
  render(<App transport={t} initial={{ screen: 'MSG-INBOX', scale: 110, ...c.initial }} />);
  await waitFor(() => expect(screen.getByTestId('station').textContent).not.toBe(''));
  await tick(5);
  if (c.setup) await waitFor(() => expect(screen.getByTestId('screen-id').textContent).toBe('first-run'));
  const p = { core, t, emcons };
  await c.prep?.(p);
  return p;
}

const rows = () => Array.from(screen.getByTestId('key-list').querySelectorAll('[data-key]')).map((e) => ({
  id: e.getAttribute('data-key-id')!, key: e.getAttribute('data-key')!, ready: e.getAttribute('data-key-ready') === 'true',
}));
const row = (key: string) => rows().find((r) => r.key === key);

function press(key: string) {
  const at = document.activeElement && document.activeElement !== document.body ? document.activeElement : window;
  fireEvent.keyDown(at, pressOf(key));
}

/** What the operator would see change: the page, or an act. A line that only says no is not a change. */
const seen = (p: Page) => JSON.stringify([
  screen.getByTestId('screen-id').textContent, screen.getByTestId('layer').getAttribute('data-text-id'), document.documentElement.dataset.theme,
  document.documentElement.style.getPropertyValue('--scale'), screen.queryByTestId('confirm') !== null, screen.queryByTestId('help-marks') !== null,
  document.activeElement?.id === 'probe-field', probe.ran.length, p.emcons.length,
]);

/** Press each key of the list, each on a fresh page, and compare: ready is true exactly when the key did something. */
async function agrees(c: Case): Promise<Record<string, boolean>> {
  await open(c);
  const keys = rows();
  expect(new Set(keys.map((k) => k.id)).size).toBe(keys.length); // a name is one action
  expect(keys.length).toBeGreaterThan(0);
  const said: Record<string, boolean> = {};
  const did: Record<string, boolean> = {};
  for (const k of keys) {
    const p = await open(c);
    said[k.key] = row(k.key)!.ready;
    const before = seen(p);
    press(k.key);
    await tick(5);
    did[k.key] = seen(p) !== before;
  }
  expect(said).toEqual(did);
  return said;
}

afterEach(() => { cleanup(); clearMarks(); });

const ACTS = [own('k'), own('K', { changes: true }), own('u', { unavailable: 'no tuner' }), own('Ctrl+Enter', { changes: true }), own('Escape')];
const BOX = [own('Ctrl+Enter', { changes: true }), own('Escape', { closesBox: true })];
const down = async ({ t }: Page) => { act(() => t.setDown(true)); await tick(); };
const focus = async () => { act(() => document.getElementById('probe-field')!.focus()); };

describe('data-key-ready is what the keypress does', () => {
  it('on a screen: its own keys and the frame\'s', async () => {
    const r = await agrees({ name: 'screen', actions: ACTS });
    expect(r).toMatchObject({ k: true, K: true, u: false, 'Ctrl+Enter': true, Escape: true, F1: true, F3: false, F4: false, F10: true, F11: true, F12: true, q: true, '?': true, 'Shift+F1': true, 'Ctrl+=': true });
  }, 60_000);
  it('the link is down: what changes the core is refused, and radio silence still goes', async () => {
    const r = await agrees({ name: 'down', actions: ACTS, prep: down });
    expect(r).toMatchObject({ k: true, K: false, 'Ctrl+Enter': false, F11: true, F2: true });
  }, 60_000);
  it('a Station screen in the Operate layer', async () => {
    const r = await agrees({ name: 'layer', initial: { screen: 'TUNER', layer: 'operate' }, actions: ACTS });
    expect(r).toMatchObject({ k: false, F8: true, F9: false });
  }, 60_000);
  it('the Station layer', async () => {
    expect(await agrees({ name: 'station', initial: { screen: 'MSG-OUTBOX', layer: 'station' }, actions: ACTS })).toMatchObject({ F4: true, F5: false, F9: true });
  }, 60_000);
  it('MAIN: the letters, by layer, and nowhere to go back to', async () => {
    const r = await agrees({ name: 'main', initial: { screen: 'MAIN' } });
    expect(r).toMatchObject({ m: true, b: false, Escape: false, q: false, F10: false });
    expect(await agrees({ name: 'main station', initial: { screen: 'MAIN', layer: 'station' } })).toMatchObject({ m: true, b: true });
  }, 60_000);
  it('MAIN with a box open: no letter opens a screen under it', async () => {
    expect(await agrees({ name: 'main box', initial: { screen: 'MAIN' }, actions: BOX })).toMatchObject({ m: false, Escape: true });
  }, 60_000);
  it('a field has the focus: letters are typing, Esc leaves the field', async () => {
    const r = await agrees({ name: 'field', actions: ACTS, field: true, prep: focus });
    expect(r).toMatchObject({ k: false, q: false, '?': false, 'Ctrl+Enter': true, Escape: true, F2: true });
    await open({ name: 'field', actions: ACTS, field: true, prep: focus });
    expect(row('Escape')!.id).toBe('frame.leave-field');
  }, 60_000);
  it('a field in a box: the one Esc closes the box', async () => {
    await agrees({ name: 'box field', actions: BOX, field: true, prep: focus });
    await open({ name: 'box field', actions: BOX, field: true, prep: focus });
    expect(row('Escape')).toMatchObject({ id: 'msg-inbox.back', ready: true });
  }, 60_000);
  it('first start: the theme, the guide and the screen\'s own keys', async () => {
    expect(await agrees({ name: 'first', setup: true, actions: ACTS })).toMatchObject({ k: true, K: true, F1: true, F12: true, F2: false, F11: false, q: false });
  }, 60_000);
  it('HELP and the guide do not open themselves again', async () => {
    expect(await agrees({ name: 'help', initial: { screen: 'HELP' } })).toMatchObject({ 'Shift+F1': false, F1: true });
    expect(await agrees({ name: 'guide', initial: { screen: 'guide' } })).toMatchObject({ F1: false, '?': false, 'Shift+F1': true });
  }, 60_000);
  it('the text is as large as it goes', async () => {
    expect(await agrees({ name: 'large', initial: { scale: SCALE_MAX } })).toMatchObject({ 'Ctrl+=': false, 'Ctrl+-': true, 'Ctrl+0': true });
    await open({ name: 'usual', initial: { scale: 100 } });
    expect(row('Ctrl+0')!.ready).toBe(true); // its work is done already
    for (const alias of ['Ctrl++', 'Ctrl+_']) expect(row(alias)).toBeUndefined();
  }, 60_000);
  it('GUIDE\'s outlines on MAIN: Esc clears them', async () => {
    const marks = async () => { act(() => setMarks('MAIN', [{ testid: 'action-bar', step: 1 }])); await tick(); };
    expect(await agrees({ name: 'marks', initial: { screen: 'MAIN' }, prep: marks })).toMatchObject({ Escape: true });
    await open({ name: 'marks', initial: { screen: 'MAIN' }, prep: marks });
    press('Escape');
    expect(row('Escape')!.ready).toBe(false);
  }, 60_000);
});

describe('a question', () => {
  const asked = (more: Partial<ConfirmSpec> = {}) => async () => {
    act(() => probe.ask!({ ...question, ...more }));
    await screen.findByTestId('confirm');
  };
  const armed = () => waitFor(() => expect(row('y')!.ready).toBe(true), { interval: 10 });

  it('y waits until the question is armed; n and Esc answer at once', async () => {
    await open({ name: 'q', actions: ACTS, prep: asked() });
    expect(row('y')).toEqual({ id: 'confirm.yes', key: 'y', ready: false });
    expect(row('n')).toEqual({ id: 'confirm.no', key: 'n', ready: true });
    expect(row('Escape')).toEqual({ id: 'confirm.cancel', key: 'Escape', ready: true });
    press('y');
    expect(screen.queryByTestId('confirm')).toBeTruthy();
    await armed();
    press('y');
    await waitFor(() => expect(probe.ran).toEqual(['act']));
    expect(row('y')).toBeUndefined();
  });
  it('under an armed question every other key is as the list says', async () => {
    // Any key that is not y answers No: a key of the screen or the frame does not do its own work.
    const c: Case = { name: 'q', actions: ACTS, prep: async () => { await asked()(); await armed(); } };
    await open(c);
    expect(new Set(rows().map((k) => k.id)).size).toBe(rows().length);
    const r = Object.fromEntries(rows().map((x) => [x.key, x.ready]));
    expect(Object.keys(r).filter((k) => r[k]).sort()).toEqual(['Ctrl+-', 'Ctrl+0', 'Ctrl+=', 'Escape', 'F11', 'n', 'y']);
    // F11 under a question turns radio silence on; emcon-release.test.tsx holds what follows.
    for (const key of Object.keys(r).filter((k) => !['y', 'n', 'Escape', 'F11'].includes(k))) {
      const p = await open(c);
      const scale = document.documentElement.style.getPropertyValue('--scale');
      press(key);
      await tick(5);
      expect([key, document.documentElement.style.getPropertyValue('--scale') !== scale]).toEqual([key, r[key]]);
      expect(probe.ran).toEqual([]);
      expect(p.core.calls.filter((x) => x.cmd === 'emcon')).toEqual([]);
      expect(screen.getByTestId('screen-id').textContent).toBe('MSG-INBOX');
    }
  }, 60_000);
  it('a word to type first: y and n are letters of it until it is complete', async () => {
    await open({ name: 'typed', prep: asked({ typed: 'NY' }) });
    expect(new Set(rows().map((k) => k.id)).size).toBe(rows().length);
    await tick(320);
    expect([row('y')!.ready, row('n')!.ready]).toEqual([false, false]);
    expect(row('Escape')).toEqual({ id: 'confirm.cancel', key: 'Escape', ready: true });
    expect(row('Enter')).toEqual({ id: 'confirm.enter', key: 'Enter', ready: true });
    for (const k of ['Ctrl+=', 'Ctrl+-', 'Ctrl+0']) {
      expect(row(k)!.ready).toBe(true);
      const size = document.documentElement.style.getPropertyValue('--scale');
      press(k);
      expect(document.documentElement.style.getPropertyValue('--scale')).not.toBe(size);
    }
    press('Enter'); // the word is not there yet: the panel says so
    expect(screen.getByTestId('confirm-flash').textContent).not.toBe('');
    press('n');
    press('y');
    expect(screen.getByTestId('confirm-typed').getAttribute('data-done')).toBe('false');
    expect([row('y')!.ready, row('n')!.ready]).toEqual([false, false]);
    press('Enter');
    expect(screen.getByTestId('confirm-typed').getAttribute('data-done')).toBe('true');
    expect([row('y')!.ready, row('n')!.ready]).toEqual([false, true]); // armed afresh
    expect(row('Enter')).toBeUndefined();
    expect(row('Escape')!.ready).toBe(true);
    await armed();
    press('y');
    await waitFor(() => expect(probe.ran).toEqual(['act']));
  });
  it('Esc answers No while a word is to be typed', async () => {
    await open({ name: 'typed esc', prep: asked({ typed: 'NY' }) });
    press('Escape');
    expect(screen.queryByTestId('confirm')).toBeNull();
    expect(probe.ran).toEqual([]);
  });
  it('y does nothing with the link down', async () => {
    await open({ name: 'down', prep: async (p) => { await asked()(); await armed(); await down(p); } });
    expect(row('y')!.ready).toBe(false);
    press('y');
    await tick(5);
    expect(probe.ran).toEqual([]);
  });
  it('a question being asked does not hold F11: radio silence goes on at once', async () => {
    let answer: (v: { ok: false; text: string }) => void = () => undefined;
    const check = () => new Promise<{ ok: false; text: string }>((r) => { answer = r; });
    const p = await open({ name: 'busy' });
    expect(row('F11')!.ready).toBe(true);
    act(() => probe.ask!({ ...question, check }));
    expect(screen.queryByTestId('confirm')).toBeNull();
    expect(row('F11')!.ready).toBe(true);
    press('F11');
    await waitFor(() => expect(p.core.emcon).toBe(true));
    await act(async () => { answer({ ok: false, text: 'no' }); });
  });
  it('with the link down F11 is ready, also under a question: it turns radio silence on', async () => {
    const silent: Case = { name: 'down silent', prep: async (p) => {
      press('F11');
      await waitFor(() => expect(p.core.emcon).toBe(true));
      await waitFor(() => expect(screen.getByTestId('st-emcon').getAttribute('data-text-id')).toBe('strip.emcon-on'), { timeout: 4000 });
      await down(p);
    } };
    await open(silent);
    expect(row('F11')!.ready).toBe(true);
    await open({ name: 'down question', prep: async (p) => { await asked()(); await armed(); await down(p); } });
    expect(row('F11')!.ready).toBe(true);
  }, 20_000);
  it('a letter on MAIN just after it closes is swallowed, once', async () => {
    const c: Case = { name: 'settle', initial: { screen: 'MAIN' }, prep: async () => { await asked()(); press('n'); await tick(); } };
    await open(c);
    expect(row('m')!.ready).toBe(false);
    press('m');
    expect(screen.getByTestId('screen-id').textContent).toBe('MAIN');
    expect(row('m')!.ready).toBe(true); // the first key taken ends the wait
    press('m');
    expect(screen.getByTestId('screen-id').textContent).toBe('MSG-INBOX');
    await open(c);
    expect(row('m')!.ready).toBe(false);
    await waitFor(() => expect(row('m')!.ready).toBe(true), { interval: 20 }); // and so does time
    press('m');
    expect(screen.getByTestId('screen-id').textContent).toBe('MSG-INBOX');
  });
});

// Each render of the frame works the list out again, and the page's status polls render it again and again, which
// hides a refresh that the list asks for itself. Here every setInterval is held, so no poll comes round: after the
// page has opened, only the step under test can change the list.
describe('the list is worked out again with no poll to do it', () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] }); });
  afterEach(() => { cleanup(); vi.useRealTimers(); });

  const asked = async () => {
    act(() => probe.ask!(question));
    await screen.findByTestId('confirm');
  };
  const closedByNo = async () => {
    await asked();
    press('n');
    await tick(5);
  };

  it('when the question is armed: y turns ready', async () => {
    await open({ name: 'armed', prep: asked });
    expect(row('y')!.ready).toBe(false);
    await tick(ARM_MS + 100);
    expect(row('y')!.ready).toBe(true);
  });
  it('when the settle after a question ends: a letter on MAIN turns ready', async () => {
    await open({ name: 'settled', initial: { screen: 'MAIN' }, prep: closedByNo });
    expect(row('m')!.ready).toBe(false);
    await tick(QUESTION_SETTLE_MS + 100);
    expect(row('m')!.ready).toBe(true);
  });
  it('at the first key taken after a question: a letter on MAIN turns ready', async () => {
    await open({ name: 'first key', initial: { screen: 'MAIN' }, actions: [own('Ctrl+Enter')], prep: closedByNo });
    // The line the No left would be cleared by the next key, and that draws the frame: clear it first. The key then
    // runs a screen's action that changes nothing in the frame.
    act(() => probe.clearNote!());
    expect(row('m')!.ready).toBe(false);
    press('Ctrl+Enter'); // no wait below: the settle's own timer has no part in this
    expect(probe.ran).toEqual(['Ctrl+Enter']);
    expect(row('m')!.ready).toBe(true);
  });
});

describe('the element', () => {
  it('names the screen, holds no words, is not shown, read or focused, and is outside what Ask sends', async () => {
    await open({ name: 'el', actions: ACTS });
    const el = screen.getByTestId('key-list');
    expect(el.getAttribute('data-screen-id')).toBe('MSG-INBOX');
    expect(el.textContent).toBe('');
    expect(el.hidden).toBe(true);
    expect(el.getAttribute('aria-hidden')).toBe('true');
    expect(el.querySelector('[tabindex], a, button, input, [title], [aria-label]')).toBeNull();
    expect(el.closest('main')).toBeNull(); // the snapshot is of <main> (App.tsx dispatch)
    for (const c of Array.from(el.children)) expect(c.getAttributeNames().sort()).toEqual(['data-key', 'data-key-id', 'data-key-ready']);
    press('F2');
    expect(el.getAttribute('data-screen-id')).toBe('MSG-COMPOSE');
  });
  it('has one entry for each key, and the screen\'s own wins', async () => {
    await open({ name: 'own', actions: [own('q'), own('F5'), own('k'), own('k', { keyId: 'dev-confirm.transmit', bar: false })] });
    const keys = rows().map((r) => r.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(row('q')!.id).toBe('bar-end.main');
    expect(row('k')!.id).toBe('msg-inbox.gotItQsl'); // the first is the one the frame runs
    expect(row('F5')!.id).toBe('fkeys.outbox'); // frameKey takes an F-key before the screen
  });
  it('follows a field that is removed or disabled while it has the focus', async () => {
    for (const how of ['remove', 'disable'] as const) {
      await open({ name: how, actions: ACTS, field: true, prep: focus });
      expect(row('k')!.ready).toBe(false);
      act(() => { probe.drop!(how); if (how === 'disable') (document.activeElement as HTMLElement).blur(); });
      await waitFor(() => expect(row('k')!.ready).toBe(true));
    }
  });
  it('a name on two keys fails where it is shown', () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    probe.actions = [own('k'), own('K', { keyId: 'msg-inbox.gotItQsl' })];
    expect(() => render(<App transport={new StubTransport(new StubCore(), 0)} initial={{ screen: 'MSG-INBOX' }} />)).toThrow(/on two keys/);
    quiet.mockRestore();
  });
  it('settles: a page at rest does not write it again', async () => {
    await open({ name: 'rest', actions: ACTS });
    await tick(50);
    let n = 0;
    const o = new MutationObserver((m) => { n += m.length; });
    o.observe(screen.getByTestId('key-list'), { subtree: true, childList: true, attributes: true });
    await tick(400);
    o.disconnect();
    expect(n).toBe(0);
  });
  it('an action with no name fails where it is shown', async () => {
    const quiet = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    for (const keyId of [undefined, 'dev-confirm.nothing', 'no-table.mark', 'mark']) {
      cleanup();
      probe.actions = [own('k', { keyId: keyId as Action['keyId'] })];
      expect(() => render(<App transport={new StubTransport(new StubCore(), 0)} initial={{ screen: 'MSG-INBOX' }} />)).toThrow(/no name/);
    }
    quiet.mockRestore();
  });
});
