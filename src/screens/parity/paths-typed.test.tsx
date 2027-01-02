import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import type { ConfirmSpec, OpenConfirm } from '../../confirm/controller';
import { ConfirmPanel } from '../../confirm/ConfirmPanel';
import { judgeTyping, notExact, typeIt } from '../../confirm/protected';
import { forgetRemembered } from '../msg/MsgList';
import { hidePaths, pathNotShown } from '../../core/paths';


afterEach(() => {
  cleanup();
  forgetRemembered();
});
describe('no path the core sends reaches the page', () => {

  it('hidePaths keeps the sentence and replaces each path', () => {
    expect(hidePaths('no word log at /var/lib/gale/local/words.jsonl')).toBe(`no word log at ${pathNotShown()}`);
    expect(hidePaths('read /a/b and /c failed')).toBe(`read ${pathNotShown()} and ${pathNotShown()} failed`);
    expect(hidePaths('no scanner socket is set')).toBe('no scanner socket is set');
    expect(hidePaths(undefined)).toBe('');
  });
});
describe('N10: the typed check of an unknown-origin form', () => {

  const key = (k: string, isTrusted = true, extra: Partial<KeyboardEvent> = {}) => ({ key: k, isTrusted, timeStamp: 10_000, ...extra });
  it('judgeTyping: trusted keys only; Enter only when exact; Esc is No', () => {
    expect(judgeTyping(key('w'), '', 'WX_NET')).toEqual({ kind: 'typing', buffer: 'W' });
    expect(judgeTyping(key('Backspace'), 'WX', 'WX_NET')).toEqual({ kind: 'typing', buffer: 'W' });
    expect(judgeTyping(key('Enter'), 'WX_NE', 'WX_NET')).toEqual({ kind: 'mismatch', buffer: 'WX_NE' });
    expect(judgeTyping(key('Enter'), 'WX_NET', 'WX_NET')).toEqual({ kind: 'done' });
    expect(judgeTyping(key('x', false), 'W', 'WX_NET')).toEqual({ kind: 'untrusted', buffer: 'W' });
    expect(judgeTyping(key('v', true, { ctrlKey: true }), 'W', 'WX_NET')).toEqual({ kind: 'ignore', buffer: 'W' });
    expect(judgeTyping(key('Escape'), 'W', 'WX_NET')).toEqual({ kind: 'no' });
  });
  it('the panel: no y counts before the ID is typed and Enter pressed; a click or a synthetic key types nothing', () => {
    let answer: string | null = null;
    const spec: ConfirmSpec = { title: 't', lines: [], question: 'q', typed: 'WX_NET', act: async () => ({ text: '' }) };
    const c: OpenConfirm = { spec, lines: ['l'], modem: 'loopback', training: false, prepareIds: [], written: [], writeText: '', preparedAt: 0, conn: 0, seq: 1 };
    // jsdom's events are never trusted: these rules read a key whose code is 'trusted' as a
    // physical one (the real trusted path is the Playwright walk), and say yes to such a y.
    const asTrusted = (ev: KeyboardEvent) => ({ key: ev.key, isTrusted: ev.code === 'trusted', repeat: ev.repeat, ctrlKey: ev.ctrlKey, altKey: ev.altKey, metaKey: ev.metaKey, timeStamp: ev.timeStamp });
    render(<ConfirmPanel confirm={c} onAnswer={(v) => { answer = v; }}
      judge={(ev) => (ev.key === 'y' && (ev as KeyboardEvent).code === 'trusted' ? 'yes' : 'no')}
      judgeType={(ev, b, e) => judgeTyping(asTrusted(ev as KeyboardEvent), b, e)} />);
    const panel = screen.getByTestId('confirm');
    const trusted = (k: string) => fireEvent.keyDown(panel, { key: k, code: 'trusted' });
    trusted('y');
    expect(answer).toBeNull(); // a y before the ID is typed is typing, not yes
    fireEvent.keyDown(panel, { key: 'W' });
    expect(screen.getByTestId('confirm-flash').textContent).toBe(typeIt());
    fireEvent.mouseDown(screen.getByTestId('confirm-yes'));
    expect(answer).toBeNull();
    for (const k of ['Backspace', 'W', 'X', '_', 'N', 'E']) trusted(k);
    trusted('Enter');
    expect(screen.getByTestId('confirm-flash').textContent).toBe(notExact());
    trusted('T');
    trusted('Enter');
    expect(screen.getByTestId('confirm-typed').getAttribute('data-done')).toBe('true');
    trusted('y');
    expect(answer).toBe('yes');
  });
});