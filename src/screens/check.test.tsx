import { setLang, t as expectedSheetText } from '../sheet';
import { cleanup } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { forgetRemembered } from './msg/MsgList';
import { checkLegend, checkLine, CHECK_MARK, CHECK_WORDS, checkDetail, noCheckLine, NO_CHECK_WHY, NO_HEADER, resultMark, resultWord } from './check';
import { noHeader } from './msg/rows';
import { burstWhy } from './rxlog/RxLog';
import { lineText, listWhy, type RxRow } from './rxlog/rx';


afterEach(() => {
  cleanup();
  forgetRemembered();
});
describe('the wording map', () => {
  it('marks are one character; ✓ says its limit; no check names its reason', () => {
    expect(CHECK_MARK.whole).toHaveLength(1);
    expect(CHECK_MARK.wrong).toHaveLength(1);
    expect(resultMark('real')).toBe(expectedSheetText('check.mark-whole'));
    expect(resultMark('content wrong')).toBe(expectedSheetText('check.mark-wrong'));
    expect(resultMark('UNVERIFIED')).toBe('');
    expect(resultMark('no decode')).toBe('');
    for (const r of ['real', 'UNVERIFIED', 'content wrong']) expect(resultWord(r)).toBe(expectedSheetText('check.decoded'));
    expect(resultWord('no decode')).toBe('no decode');
    expect(checkDetail('real', '')).toBe(expectedSheetText('check.detail-whole', {
      mark: expectedSheetText('check.mark-whole'), words: CHECK_WORDS.whole, limit: CHECK_WORDS.wholeLimit,
    }));
    expect(checkDetail('content wrong', '')).toBe(expectedSheetText('check.detail-wrong', {
      mark: expectedSheetText('check.mark-wrong'), words: CHECK_WORDS.wrong,
    }));
    expect(checkDetail('UNVERIFIED', NO_CHECK_WHY.snr)).toBe(expectedSheetText('check.no-check-line', {
      prefix: CHECK_WORDS.none, why: NO_CHECK_WHY.snr,
    }));
    expect(noCheckLine('')).toBe(expectedSheetText('check.no-check-line', {
      prefix: CHECK_WORDS.none, why: NO_CHECK_WHY.none,
    }));
    expect(NO_CHECK_WHY.build).toBe(expectedSheetText('check.why-build'));
    expect(NO_CHECK_WHY.mode).toBe(expectedSheetText('check.why-mode'));
    expect(checkLegend()).toHaveLength(3);
    expect(checkLegend().join('\n')).not.toMatch(/unverified/i);
  });
  it('a list line never carries a no-check reason or the word; the burst view does carry the reason', () => {
    const r: RxRow = { id: 'x', t: '2026-11-23T01:01:00.000Z', stream: 'rsp2:scan:1', src: 'capture', event: 'decoded', waveform: '110A', mode: '600L', result: 'UNVERIFIED', why: '0 of 3 blocks whole' };
    expect(lineText(r)).not.toMatch(/unverified|blocks whole/i);
    expect(listWhy(r)).toBe('');
    expect(burstWhy({ src: 'live', event: 'checked', result: 'real', why: 'full decoded payload matches the confirmed local transmission' }))
      .toBe(`${checkDetail('real', '')}; full decoded payload matches the confirmed local transmission`);
    expect(burstWhy(r)).toBe(expectedSheetText('check.no-check-line', { prefix: CHECK_WORDS.none, why: r.why ?? '' }));
    expect(listWhy({ ...r, result: 'no decode', why: 'no preamble lock' })).toBe('no preamble lock');
  });
});
describe('a decode with no header: a dim mark in a list, never UNKNOWN; the detail says why', () => {

  it('the wording', () => {
    expect(NO_HEADER.mark).toBe('—');
    expect(NO_HEADER.detail).toBe(expectedSheetText('check.header-detail'));
    expect(noHeader({ unverified: true }, 'UNKNOWN')).toBe(true);
    expect(noHeader({ unverified: true }, 'AAM493')).toBe(false);
    expect(noHeader({ core_state: 'received' }, 'UNKNOWN')).toBe(false);
  });
});
describe('the count of a part check carries the limit of the check (Alex-Pennington/mARScom-modem#100)', () => {
  it.each(['en', 'ste'])('%s', (l) => {
    setLang(l);
    try {
      expect(checkLine({ state: 'part', verified: 30, bytes: 45 })).toContain(l === 'en'
        ? '30 of 45 bytes; not proof against a few wrong bytes.' : '30 of 45 bytes. It is not proof against a few wrong bytes.');
    } finally {
      setLang(null);
    }
  });
});
// Alex-Pennington/mARScom-modem#99: gale-rx adds an end to the phrase (tools/gale_rx.py, an audio overrun), and
// the result stays "real". A list and MAIN have one line each at 1280x720, so each shows the part that fits.
describe('the phrase of a whole check, with or without an end, is never shown', () => {
  const END = '; an audio overrun overlaps it';
  it.each(['', END])('end "%s": list, MAIN and burst view', (end) => {
    const line = { result: 'real', why: `content check verified every byte${end}` };
    expect(listWhy(line)).toBe(`${CHECK_WORDS.whole}; ${CHECK_WORDS.wholeNot}${end}`);
    expect(listWhy(line, true)).toBe(`${CHECK_WORDS.whole}${end}`);
    expect(burstWhy(line)).toBe(checkLine({ state: 'good' }) + end);
  });
});