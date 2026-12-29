// The content check of a live burst (core docs/api.md, `check`): the in box marks the row, the open
// message says the sentence, and both read themselves again when status.checks changes.
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { App } from '../../App';
import { StubCore, StubTransport } from '../../core/stub';
import type { FrameState } from '../../state/frame';
import { t } from '../../sheet';
import { checkDetail, checkLine, liveCheckOf, liveLegend, liveMark, resultMark, type LiveCheck } from '../check';
import { qualityText } from '../rxlog/rx';
import { forgetRemembered } from './MsgList';
import { receptionLines } from './rows';

afterEach(() => {
  cleanup();
  forgetRemembered();
});

const DEC = 'DEC-0a1b2c3d4e5f';
const STATES: LiveCheck[] = [
  { state: 'waiting' }, { state: 'good', verified: 50, bytes: 50 }, { state: 'wrong' }, { state: 'part', verified: 30, bytes: 50 },
  { state: 'other' }, { state: 'none', why: 'no check for this mode' }, { state: 'no_result' },
];
const SLOW = { timeout: 4000 };

/** A stub core whose decode row carries `check`, and whose status.checks moves with it. */
function checking(initial: Partial<FrameState>) {
  const core = new StubCore();
  core.practiceDecodes();
  const now: { check: LiveCheck | undefined; rev: number } = { check: undefined, rev: 0 };
  const handle = core.handle.bind(core);
  core.handle = (req) => {
    const reply = handle(req);
    const mark = (v: unknown) => (Array.isArray(v)
      ? v.map((r: { id?: string }) => (r.id === DEC && now.check ? { ...r, check: now.check } : r)) : v);
    if (req.cmd === 'status') return { ...reply, checks: now.rev };
    if (req.cmd === 'list') return { ...reply, messages: mark(reply.messages) };
    if (req.cmd === 'get') return { ...reply, inbox: mark(reply.inbox) };
    return reply;
  };
  render(<App transport={new StubTransport(core, 0)} initial={{ screen: 'MAIN', ...initial }} />);
  return { core, set: (c: LiveCheck) => { now.check = c; now.rev += 1; } };
}

describe('the marks and sentences', () => {
  it('each state has its own sign and words, and its own sentence', () => {
    const marks = STATES.map((c) => liveMark(c.state));
    expect(new Set(marks).size).toBe(STATES.length);
    for (const m of marks) expect(m).toMatch(/^\S \S.*\S$/);
    for (const m of marks) expect(liveLegend()).toContain(m);
    expect(new Set(STATES.map(checkLine)).size).toBe(STATES.length);
    expect(checkLine(STATES[3])).toContain('30 of 50 bytes');
    expect(liveCheckOf({ check: { state: 'from a later core' } })?.state).toBe('none');
    expect(liveCheckOf({})).toBeNull();
  });

  it('a live good mark says its limit, and RX LOG says the same sentence', () => {
    expect(checkLine({ state: 'good' })).toContain(t('check.words-whole-limit'));
    expect(checkDetail('real', 'content check verified every byte')).toBe(checkLine({ state: 'good' }));
    expect(checkDetail('content wrong', '')).toBe(checkLine({ state: 'wrong' }));
  });

  it('RX LOG never says no content check for a check that ran or has not run yet', () => {
    const none = t('check.words-none');
    const part = 'content check: content not verifiable (window check NOT VERIFIABLE in block 1)';
    const other = 'content check: not checked (the check decoded other bytes than gale-rx did)';
    for (const why of [part, other, 'decoded live; the content check follows']) {
      expect(checkDetail('UNVERIFIED', why)).toContain(why);
      expect(checkDetail('UNVERIFIED', why)).not.toContain(none);
    }
    expect(resultMark('UNVERIFIED', part)).toBe(t('check.mark-part'));
    expect(resultMark('UNVERIFIED', other)).toBe(t('check.mark-other'));
    expect(checkDetail('UNVERIFIED', 'content check: not checked (re-encode check not installed)')).toContain(none);
  });

  it('a 110A quality says which quantity it is', () => {
    expect(qualityText(0.6, { waveform: '110A', mode: '600S', src: 'live' })).toBe(t('rxlog-quality.weakest', { n: 0.6 }));
    for (const src of ['recording', 'capture']) expect(qualityText(35.8, { waveform: '110A', mode: '150S', src })).toBe(t('rxlog-quality.start', { n: 35.8 }));
    expect(qualityText(9, { waveform: '110D', mode: 'D7S', src: 'live' })).toBe('9 dB');
    expect(qualityText(9, { waveform: '110A', mode: '75S', src: 'live' })).toBe('9 dB');
    const block = { report: 'controller', waveform: '110A', mode: '600S', quality_db: 1.5 };
    expect(receptionLines(block).join('\n')).toContain(t('view-heard-db.weakest', { db: 1.5 }));
    expect(receptionLines({ ...block, report: 'capture' }).join('\n')).toContain(t('view-heard-db.start', { db: 1.5 }));
  });
});

describe('the screens read themselves again', () => {
  it('MSG-INBOX shows each state in turn and keeps the selection', async () => {
    const { core, set } = checking({ screen: 'MSG-INBOX' });
    await screen.findByTestId('inbox-row-0');
    expect(screen.queryByTestId('check-mark')).toBeNull();
    expect(screen.queryByTestId('inbox-check-legend')).toBeNull();
    fireEvent.click(screen.getByTestId('inbox-row-0'));
    for (const c of STATES) {
      set(c);
      await waitFor(() => expect(screen.getByTestId('check-mark').textContent).toBe(liveMark(c.state)), SLOW);
      expect(screen.getByTestId('inbox-row-0').getAttribute('aria-selected')).toBe('true');
      expect(screen.getByTestId('decode-tag').textContent).not.toContain(t('check.words-none'));
    }
    expect(screen.getByTestId('inbox-check-legend').textContent).toBe(liveLegend());
    expect(core.calls.filter((c) => c.cmd === 'get')).toHaveLength(0);
  }, 40_000);

  it('MSG-VIEW changes its sentence, keeps the tab and an open panel, and does not mark the message read again', async () => {
    const { core, set } = checking({ screen: 'MSG-VIEW', msg: DEC });
    await screen.findByTestId('view-head');
    expect(screen.queryByTestId('view-check')).toBeNull();
    set({ state: 'waiting' });
    await waitFor(() => expect(screen.getByTestId('view-check').textContent).toBe(checkLine({ state: 'waiting' })), SLOW);
    expect(screen.getByTestId('view-unverified').textContent).not.toContain(t('check.why-decode'));
    fireEvent.click(screen.getByTestId('tab-EVENTS'));
    fireEvent.keyDown(window, { key: 't' });
    fireEvent.change(screen.getByTestId('f-tag'), { target: { value: 'half typed' } });
    const pane = screen.getByTestId('view-pane');
    set({ state: 'wrong' });
    await waitFor(() => expect(screen.getByTestId('view-check').textContent).toBe(checkLine({ state: 'wrong' })), SLOW);
    expect((screen.getByTestId('f-tag') as HTMLInputElement).value).toBe('half typed');
    expect(screen.getByTestId('view-pane')).toBe(pane);
    expect(pane.getAttribute('data-tab')).toBe('EVENTS');
    expect(core.calls.filter((c) => c.cmd === 'get').filter((c) => c.read === 'Y')).toHaveLength(1);
    expect(core.calls.filter((c) => c.cmd === 'get').length).toBeGreaterThanOrEqual(3);
  }, 20_000);

  it('MAIN names the check on the Received line', async () => {
    const { set } = checking({ screen: 'MAIN' });
    await screen.findByTestId('main-received');
    set({ state: 'wrong' });
    await waitFor(() => expect(screen.getByTestId('main-received').textContent).toContain(liveMark('wrong')), SLOW);
  });
});
