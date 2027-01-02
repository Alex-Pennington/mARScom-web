import { cleanup } from '@testing-library/react';
import { fmt, t as sheetText } from '../../sheet';
import { afterEach, describe, expect, it } from 'vitest';
import { READ_ONLY, RX_READS } from '../../core/calls';
import { forgetRemembered } from '../msg/MsgList';
import { freqNotShown, fullTime, modeText, nextChoice, passes, qualityText, RESULTS, safeText, shortTime, streamChoices, toneOf, type RxRow } from './rx';
import { deduped } from './rx';


afterEach(() => {
  cleanup();
  forgetRemembered();
});
describe('rx.ts: the words and the colours', () => {

  it('time dd-hhmmZ in the list, to the ms in the burst; mode 110A 600L; quality N dB', () => {
    expect(shortTime('2026-11-23T01:01:00.123Z')).toBe('23-0101Z');
    expect(shortTime('not a time')).toBe('-');
    expect(fullTime('2026-11-23T01:01:00.123Z')).toBe('2026-11-23 01:01:00.123Z');
    expect(modeText({ waveform: '110A', mode: '600L' })).toBe('110A 600L');
    expect(modeText({ waveform: '110D' })).toBe('110D');
    expect(modeText({})).toBe('-');
    expect(qualityText(17.25)).toBe(fmt('rxlog-quality', { n: 17.3 }));
    expect(qualityText(12)).toBe(fmt('rxlog-quality', { n: 12 }));
    expect(qualityText(undefined)).toBe('-');
  });
  it('the frozen result words, never PASS or FAIL', () => {
    expect([...RESULTS]).toEqual(['real', 'UNVERIFIED', 'content wrong', 'no decode', 'not checked']);
  });
  it('heard orange, real green, decoded with no check plain; failed, content wrong, no decode and lost red', () => {
    expect(toneOf({ event: 'heard' })).toBe('heard');
    expect(toneOf({ event: 'checked', result: 'real' })).toBe('real');
    expect(toneOf({ event: 'decoded', result: 'UNVERIFIED' })).toBe('decoded');
    expect(toneOf({ event: 'checked', result: 'content wrong' })).toBe('bad');
    expect(toneOf({ event: 'failed', result: 'no decode' })).toBe('bad');
    expect(toneOf({ event: 'failed' })).toBe('bad');
    expect(toneOf({ event: 'lost', result: 'not checked' })).toBe('bad');
    expect(toneOf({ event: 'cue', result: 'not checked' })).toBeNull();
    expect(toneOf({ event: 'follow' })).toBeNull();
  });
  it('no frequency is ever drawn, and no path', () => {
    for (const v of ['7.074 MHz', 'on 14100 kHz', '3596.000', '600Hz tone']) expect(safeText(v), v).toBe(freqNotShown());
    expect(safeText('lost sync in block 2')).toBe('lost sync in block 2');
    expect(safeText('no file at /srv/store/modem-rx')).toBe('no file at ' + sheetText('core.path-not-shown'));
  });
  it('filters: a receiver takes all of its streams; the stream steps are all, each receiver, each stream', () => {
    const r = (stream: string, result?: string): RxRow => ({ id: stream, t: '2026-11-23T01:01:00.000Z', stream, src: 'live', event: 'checked', result });
    expect(passes(r('rsp2:scan:3', 'real'), 'rsp2', '')).toBe(true);
    expect(passes(r('rsp2:scan:3', 'real'), 'rsp2:scan', '')).toBe(true);
    expect(passes(r('rsp2:scan:3', 'real'), 'rsp2:sc', '')).toBe(false);
    expect(passes(r('ft897:NET', 'real'), 'rsp2', '')).toBe(false);
    expect(passes(r('ft897:NET', 'real'), '', 'UNVERIFIED')).toBe(false);
    expect(streamChoices([r('rsp2:scan:3'), r('ft897:NET'), r('rsp2:scan:3')])).toEqual(['', 'ft897', 'rsp2', 'ft897:NET', 'rsp2:scan:3']);
    // The heads come from the lines, never from a list here: any radio's stream head is a step.
    expect(streamChoices([r('draws857:park'), r('draws857:scan:1')])).toEqual(['', 'draws857', 'draws857:park', 'draws857:scan:1']);
    expect(nextChoice(['', 'a', 'b'], 'b')).toBe('');
    expect(nextChoice(['', 'a', 'b'], 'gone')).toBe('');
  });
  it('the calls are reads, listed in one place', () => {
    expect(Object.keys(RX_READS).sort()).toEqual(['receivers_status', 'rx_log']);
    for (const c of Object.keys(RX_READS)) expect(READ_ONLY as readonly string[], c).toContain(c);
  });
});
describe('review fixes (v0.2 RX LOG)', () => {

  it('deduped keeps one copy of a line read twice, and two lines that differ only in why', () => {
    const a: RxRow = { id: 'x', t: '2026-11-23T01:01:00.000Z', stream: 'rsp2:scan:1', src: 'capture', event: 'heard', why: 'one' };
    const rows = deduped([a, { ...a, id: 'y' }, { ...a, why: 'two' }]);
    expect(rows.map((r) => r.id)).toEqual(['2026-11-23T01:01:00.000Z rsp2:scan:1 heard', '2026-11-23T01:01:00.000Z rsp2:scan:1 heard (2)']);
  });
});