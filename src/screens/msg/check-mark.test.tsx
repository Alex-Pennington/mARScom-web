import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { t } from '../../sheet';
import { checkDetail, checkLine, liveCheckOf, liveLegend, liveMark, resultMark, type LiveCheck } from '../check';
import { qualityText } from '../rxlog/rx';
import { forgetRemembered } from './MsgList';
import { receptionLines } from './rows';

const STATES: LiveCheck[] = [
  { state: 'waiting' }, { state: 'good', verified: 50, bytes: 50 }, { state: 'wrong' }, { state: 'part', verified: 30, bytes: 50 },
  { state: 'other' }, { state: 'none', why: 'no check for this mode' }, { state: 'no_result' },
];

afterEach(() => {
  cleanup();
  forgetRemembered();
});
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