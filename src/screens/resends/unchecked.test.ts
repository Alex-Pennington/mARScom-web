// The lines RESENDS shows for a request whose signature can't be checked (unchecked.ts). The
// reply's shape is the core's docs/api.md, parts_queue unchecked_rows.
import { describe, expect, it } from 'vitest';
import { uncheckedLines, uncheckedRows, type UncheckedRow } from './unchecked';

const row: UncheckedRow = { request: 'R1', station: 'STA-B', signer: 'STA-C', kind: 'tape', tag: 'ABCDEFGH', parts: '2 4', why: 'no_card', reason: 'r' };
const ids = (x: UncheckedRow) => uncheckedLines(x).map((l) => l['data-text-id']);

describe('uncheckedRows', () => {
  it('is empty with an older core, which gives no list', () => {
    expect(uncheckedRows(null)).toEqual([]);
    expect(uncheckedRows({ ok: true, rows: [] })).toEqual([]);
  });
  it('takes the rows that name a request', () => {
    expect(uncheckedRows({ ok: true, unchecked_rows: [row, { station: 'STA-D' }] })).toEqual([row]);
  });
});

describe('uncheckedLines', () => {
  it('says who says it asks, for what, and that the name is not proven', () => {
    const words = uncheckedLines(row)[0].children;
    for (const part of ['STA-B', 'tape', 'ABCDEFGH', '2 4', 'not proven']) expect(words).toContain(part);
  });
  it('names the station whose card is needed: the one on the signature line', () => {
    const line = uncheckedLines(row)[1];
    expect(line['data-text-id']).toBe('resends.unchecked.no-card');
    expect(line.children).toContain('STA-C');
  });
  it('tells a bad, a damaged, a missing signature and another reason apart', () => {
    expect(ids({ ...row, why: 'bad_signature' })[1]).toBe('resends.unchecked.bad');
    expect(ids({ ...row, why: 'bad_signature', signer: '' })[1]).toBe('resends.unchecked.damaged');
    expect(ids({ ...row, why: 'not_signed', signer: '' })[1]).toBe('resends.unchecked.unsigned');
    expect(uncheckedLines({ ...row, why: 'no_message', reason: 'gone from the store' })[1].children).toContain('gone from the store');
  });
});
