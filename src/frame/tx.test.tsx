// The TX indicator (tx_state): each state, beside the INCOMING display, a key shorter than the questions'
// interval, and a reading too old. Tags and data-state only, never words.
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '../App';
import { StubCore, StubTransport } from '../core/stub';
import { CHANGING } from '../core/calls';
import { TxWatch, TX_MIN_SHOW_MS, TX_STALE_MS } from './tx';

afterEach(cleanup);

const reply = (state: string, orders = 0, more: Record<string, unknown> = {}) => ({ ok: true, state, instance: '7', orders, ...more });

describe('TxWatch', () => {
  it('on, off and unread as the core gives them; nothing read yet is unread', () => {
    const w = new TxWatch();
    expect(w.view(0).state).toBe('unread');
    w.take(reply('off'), 0, 5);
    expect(w.view(10).state).toBe('off');
    w.take(reply('on', 1), 250, 255);
    expect(w.view(260).state).toBe('on');
    w.take(reply('unread', 1, { why: 'no answer' }), 1500, 1505);
    expect(w.view(1510)).toEqual({ state: 'unread', why: 'no answer' });
  });
  it('a failed reply, or a state it does not know, is unread and never off', () => {
    const w = new TxWatch();
    w.take({ ok: false, error: 'unknown cmd' }, 0, 1);
    expect(w.view(2).state).toBe('unread');
    w.take(reply('idle'), 10, 11);
    expect(w.view(12).state).toBe('unread');
  });
  it('a reading older than the limit is unread, counted from its question', () => {
    const w = new TxWatch();
    w.take(reply('off'), 0, 400);
    expect(w.view(TX_STALE_MS).state).toBe('off');
    expect(w.view(TX_STALE_MS + 1).state).toBe('unread');
  });
  it('a key that began and ended between two questions shows for the minimum time', () => {
    const w = new TxWatch();
    w.take(reply('off', 4), 0, 0);
    w.take(reply('off', 5), 250, 250);
    expect(w.view(250).state).toBe('on');
    w.take(reply('off', 5), 500, 500);
    expect(w.view(250 + TX_MIN_SHOW_MS - 1).state).toBe('on');
    expect(w.view(250 + TX_MIN_SHOW_MS).state).toBe('off');
  });
  it('one short on stays for the minimum time; a long one ends with its reading', () => {
    const w = new TxWatch();
    w.take(reply('off'), 0, 0);
    w.take(reply('on', 1), 100, 100);
    w.take(reply('off', 1), 200, 200);
    expect(w.view(200).state).toBe('on');
    expect(w.view(100 + TX_MIN_SHOW_MS).state).toBe('off');
    w.take(reply('on', 2), 1000, 1000);
    w.take(reply('on', 2), 3000, 3000);
    w.take(reply('off', 2), 3250, 3250);
    expect(w.view(3250).state).toBe('off');
  });
  it("another controller's count, or the first reading, is no key", () => {
    const w = new TxWatch();
    w.take(reply('off', 9), 0, 0);
    expect(w.view(0).state).toBe('off');
    w.take(reply('off', 12, { instance: '8' }), 250, 250);
    expect(w.view(250).state).toBe('off');
  });
});

describe('the indicator in the App', () => {
  const setup = (core = new StubCore()) => {
    const t = new StubTransport(core, 0);
    render(<App transport={t} initial={{ screen: 'MAIN' }} />);
    return { core, t };
  };
  const shows = async (state: string) => {
    for (const id of ['tx-indicator', 'main-tx-indicator']) {
      await waitFor(() => expect(screen.getByTestId(id).getAttribute('data-state')).toBe(state), { timeout: 3000 });
    }
  };

  it('stands beside the INCOMING display in the title bar and in MAIN, and follows the core, reading only', async () => {
    const { core } = setup();
    await shows('off');
    expect(screen.getByTestId('tx-indicator').parentElement).toBe(screen.getByTestId('title-bar'));
    expect(screen.getByTestId('main-tx-indicator').parentElement).toBe(screen.getByTestId('main-incoming'));
    expect(screen.getByTestId('tx-indicator').getAttribute('data-text-id')).toBe('tx.off');
    core.tx = { state: 'on', instance: 'stub', orders: 1 };
    await shows('on');
    core.tx = { state: 'unread', why: 'the station controller does not answer', instance: 'stub', orders: 1 };
    await shows('unread');
    expect(core.calls.filter((c) => (CHANGING as readonly string[]).includes(c.cmd))).toEqual([]);
  });

  it('shows a key that the questions never saw keyed', async () => {
    const { core } = setup();
    await shows('off');
    core.tx = { state: 'off', instance: 'stub', orders: 1 };
    await shows('on');
    await shows('off');
  });

  it('turns unread when the core stops answering, and when the link is down', async () => {
    const { t } = setup();
    await shows('off');
    t.muteCmds = ['tx_state'];
    t.muteReplies = true;
    await shows('unread');
    cleanup();
    const second = setup();
    await shows('off');
    second.t.setDown(true);
    await shows('unread');
  });

  it('turns unread, with no unhandled rejection, when the question itself fails', async () => {
    const t = new StubTransport(new StubCore(), 0);
    const real = t.request.bind(t);
    let fail = false;
    t.request = (r) => (fail && r.cmd === 'tx_state' ? Promise.reject(new Error('gone')) : real(r));
    render(<App transport={t} initial={{ screen: 'MAIN' }} />);
    await shows('off');
    fail = true;
    await shows('unread');
  });
});
