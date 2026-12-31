// A fault of the page's key list (#60) stops nothing: with the list, or the panel's part of it, made to throw at each
// use, a question opens, its y runs the act, an n drops what the core prepared, and the screen's keys still act.
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { App } from './App';
import { KEY_PROBE_ID } from './confirm/controller';
import { StubCore, StubTransport } from './core/stub';
import { KeyListStore } from './frame/KeyList';
import { pressOf } from './keys';

const fault = vi.hoisted(() => ({ list: false, answers: false, calls: 0 }));

vi.mock('./frame/key-list', async (orig) => {
  const real = await orig<typeof import('./frame/key-list')>();
  return { ...real, keyList: (c: Parameters<typeof real.keyList>[0]) => { if (fault.list) { fault.calls++; throw new Error('list fault'); } return real.keyList(c); } };
});
vi.mock('./confirm/answers', async (orig) => {
  const real = await orig<typeof import('./confirm/answers')>();
  return { ...real, answersOf: (...a: Parameters<typeof real.answersOf>) => { if (fault.answers) { fault.calls++; throw new Error('answers fault'); } return real.answersOf(...a); } };
});
// jsdom's keys are never trusted: only that flag is given (see key-list.test.tsx).
vi.mock('./confirm/protected', async (orig) => {
  const real = await orig<typeof import('./confirm/protected')>();
  return { ...real, judgeKey: (e: import('./confirm/protected').KeyLike, at: number) => real.judgeKey({ key: e.key, isTrusted: true, timeStamp: performance.now() }, at) };
});

const wait = (ms: number) => act(async () => { await new Promise((r) => setTimeout(r, ms)); });
const listed = () => screen.getByTestId('key-list').children.length;
const calls = (core: StubCore, cmd: string) => core.calls.filter((c) => c.cmd === cmd);
let said: ReturnType<typeof vi.spyOn>;
let raised: ReturnType<typeof vi.spyOn>;

beforeEach(() => {
  Object.assign(fault, { list: false, answers: false, calls: 0 });
  said = vi.spyOn(console, 'error').mockImplementation(() => undefined);
  raised = vi.spyOn(KeyListStore.prototype, 'raise').mockImplementation(() => undefined);
});
afterEach(() => { cleanup(); vi.unstubAllEnvs(); vi.restoreAllMocks(); });

const faults = () => said.mock.calls.filter((c: unknown[]) => String(c[0]).startsWith('key list:')).length;

async function page() {
  const core = new StubCore();
  render(<App transport={new StubTransport(core, 0)} initial={{ screen: 'DEV-CONFIRM' }} />);
  await screen.findByTestId('screen-DEV-CONFIRM');
  await waitFor(() => expect(screen.getByTestId('st-core').textContent).not.toBe(''));
  await wait(10);
  return core;
}

async function ask(key: string) {
  fireEvent.keyDown(window, { key });
  await screen.findByTestId('confirm');
  await wait(320);
}

for (const build of ['dev', 'production']) {
  for (const part of ['list', 'answers'] as const) {
    describe(`the ${part} throws (${build})`, () => {
      beforeEach(() => { fault[part] = true; if (build === 'production') vi.stubEnv('DEV', false); });

      it('a question opens, y runs its act, and the next question can be asked', async () => {
        const core = await page();
        await ask('X');
        expect(fault.calls).toBeGreaterThan(0);
        expect(listed()).toBe(0); // no keys known, not the last list
        expect(screen.getByTestId('key-list').getAttribute('data-screen-id')).toBe('DEV-CONFIRM');
        expect(calls(core, 'mark_all')).toHaveLength(0);
        fireEvent.keyDown(screen.getByTestId('confirm'), { key: 'y' });
        await waitFor(() => expect(calls(core, 'mark_all')).toHaveLength(1));
        await waitFor(() => expect(screen.queryByTestId('confirm')).toBeNull());
        await wait(10);
        await ask('X'); // the Confirmer let go of the last one
        fireEvent.keyDown(screen.getByTestId('confirm'), { key: 'n' });
        expect(calls(core, 'mark_all')).toHaveLength(1);
        // Said once however often it fails; raised in a dev build, and never in a station's.
        expect(faults()).toBe(1);
        expect(raised).toHaveBeenCalledTimes(build === 'dev' ? 1 : 0);
      });

      it('an n drops what the core prepared', async () => {
        const core = await page();
        await ask('T');
        const prepared = calls(core, 'key_prepare').length;
        expect(prepared).toBeGreaterThan(0);
        const dropped = () => calls(core, 'key_cancel').filter((c) => !JSON.stringify(c).includes(KEY_PROBE_ID)).length;
        expect(dropped()).toBe(0);
        fireEvent.keyDown(screen.getByTestId('confirm'), { key: 'n' });
        await waitFor(() => expect(dropped()).toBe(prepared));
        expect(screen.queryByTestId('confirm')).toBeNull();
      });

      it('the keys of the screen and the frame still act', async () => {
        await page();
        fireEvent.keyDown(window, { key: 'F3' });
        expect(screen.getByTestId('screen-id').textContent).toBe('MSG-INBOX');
        fireEvent.keyDown(window, { key: 'n' }); // the screen's own: a new message
        expect(screen.getByTestId('screen-id').textContent).toBe('MSG-COMPOSE');
      });
    });
  }
}

it('the list comes back when the fault goes', async () => {
  await page();
  expect(listed()).toBeGreaterThan(0);
  fault.list = true;
  fireEvent.keyDown(window, { key: 'F12' });
  expect(listed()).toBe(0);
  fault.list = false;
  fireEvent.keyDown(window, { key: 'F12' });
  expect(listed()).toBeGreaterThan(0);
});

it('an empty key name is a press of no key, not a throw', () => {
  for (const name of ['', 'Ctrl+']) expect(pressOf(name).key).toBe('');
});
